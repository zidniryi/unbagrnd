//! AI upscaling with Real-ESRGAN (`realesr-general-x4v3`), fully on-device.
//!
//! The model is small (under 5 MB) and compiled into the binary, so upscaling
//! works offline with nothing to download. See `assets/LICENSE-Real-ESRGAN`.

use std::sync::Mutex;

use image::{imageops, imageops::FilterType, RgbImage, RgbaImage};
use ndarray::Array4;
use ort::session::Session;
use ort::value::TensorRef;

use crate::bg_remove::session_builder;

const MODEL: &[u8] = include_bytes!("../assets/realesr-general-x4v3.onnx");

/// The network's fixed enlargement. Smaller factors are resampled from it.
const NATIVE_SCALE: u32 = 4;

/// Tiling keeps memory flat whatever the photo's size. Each tile is read with
/// `PAD` extra pixels of context on every side so no seam shows.
const TILE: u32 = 192;
const PAD: u32 = 24;

/// Largest output, in pixels, so a big photo fails with a clear message
/// instead of running the device out of memory.
#[cfg(any(target_os = "android", target_os = "ios"))]
pub const MAX_OUTPUT_PIXELS: u64 = 25_000_000;
#[cfg(not(any(target_os = "android", target_os = "ios")))]
pub const MAX_OUTPUT_PIXELS: u64 = 80_000_000;

/// Holds the lazily-built upscaling session.
#[derive(Default)]
pub struct UpscaleState(Mutex<Option<Session>>);

/// Checks the request before any work is done.
pub fn validate(width: u32, height: u32, scale: u32) -> Result<(), String> {
    if scale != 2 && scale != 4 {
        return Err("upscale factor must be 2 or 4".to_string());
    }
    if width == 0 || height == 0 {
        return Err("image has zero width or height".to_string());
    }
    let pixels = u64::from(width) * u64::from(height) * u64::from(scale * scale);
    if pixels > MAX_OUTPUT_PIXELS {
        return Err("this image is too large to upscale on this device".to_string());
    }
    Ok(())
}

/// Enlarges `image` 2x or 4x. Transparency is kept: the model restores color
/// and the alpha channel is resampled alongside it. `on_progress` receives
/// (tiles finished, total tiles).
pub fn upscale(
    state: &UpscaleState,
    image: &RgbaImage,
    scale: u32,
    mut on_progress: impl FnMut(u32, u32),
) -> Result<RgbaImage, String> {
    let (width, height) = image.dimensions();
    validate(width, height, scale)?;

    let mut guard = state
        .0
        .lock()
        .map_err(|_| "inference session lock was poisoned".to_string())?;
    if guard.is_none() {
        *guard = Some(
            session_builder()?
                .commit_from_memory(MODEL)
                .map_err(|e| format!("failed to load the model: {e}"))?,
        );
    }
    let session = guard.as_mut().expect("session was just built");

    let mut out = RgbaImage::new(width * scale, height * scale);
    let total = width.div_ceil(TILE) * height.div_ceil(TILE);
    let mut done = 0;
    on_progress(done, total);

    for y in (0..height).step_by(TILE as usize) {
        for x in (0..width).step_by(TILE as usize) {
            let (core_w, core_h) = (TILE.min(width - x), TILE.min(height - y));
            let (left, top) = (x.saturating_sub(PAD), y.saturating_sub(PAD));
            let right = (x + core_w + PAD).min(width);
            let bottom = (y + core_h + PAD).min(height);

            let mut tile = run_tile(session, image, left, top, right - left, bottom - top)?;
            if scale != NATIVE_SCALE {
                tile = imageops::resize(
                    &tile,
                    (right - left) * scale,
                    (bottom - top) * scale,
                    FilterType::Lanczos3,
                );
            }

            for oy in 0..core_h * scale {
                for ox in 0..core_w * scale {
                    let [r, g, b] = tile
                        .get_pixel((x - left) * scale + ox, (y - top) * scale + oy)
                        .0;
                    out.put_pixel(x * scale + ox, y * scale + oy, [r, g, b, 255].into());
                }
            }

            done += 1;
            on_progress(done, total);
        }
    }

    if image.pixels().any(|p| p.0[3] != 255) {
        let alpha = image::GrayImage::from_fn(width, height, |x, y| [image.get_pixel(x, y).0[3]].into());
        let alpha = imageops::resize(&alpha, width * scale, height * scale, FilterType::CatmullRom);
        for (pixel, a) in out.pixels_mut().zip(alpha.pixels()) {
            pixel.0[3] = a.0[0];
        }
    }

    Ok(out)
}

/// One forward pass over a region of `image`, returning it at 4x.
fn run_tile(
    session: &mut Session,
    image: &RgbaImage,
    left: u32,
    top: u32,
    width: u32,
    height: u32,
) -> Result<RgbImage, String> {
    let mut input = Array4::<f32>::zeros((1, 3, height as usize, width as usize));
    for y in 0..height {
        for x in 0..width {
            let pixel = image.get_pixel(left + x, top + y).0;
            for c in 0..3 {
                input[[0, c, y as usize, x as usize]] = f32::from(pixel[c]) / 255.0;
            }
        }
    }

    let tensor =
        TensorRef::from_array_view(&input).map_err(|e| format!("failed to prepare input: {e}"))?;
    let outputs = session
        .run(ort::inputs![tensor])
        .map_err(|e| format!("inference failed: {e}"))?;
    let output = outputs[0]
        .try_extract_array::<f32>()
        .map_err(|e| format!("failed to read model output: {e}"))?
        .into_dimensionality::<ndarray::Ix4>()
        .map_err(|e| format!("unexpected model output shape: {e}"))?;

    Ok(RgbImage::from_fn(width * NATIVE_SCALE, height * NATIVE_SCALE, |x, y| {
        let channel = |c| (output[[0, c, y as usize, x as usize]].clamp(0.0, 1.0) * 255.0).round() as u8;
        [channel(0), channel(1), channel(2)].into()
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn upscales_across_tile_borders_and_keeps_transparency() {
        let input = RgbaImage::from_fn(TILE + 30, 40, |x, _| {
            [120, 80, 40, if x < 100 { 0 } else { 255 }].into()
        });
        let mut progress = Vec::new();
        let out = upscale(&UpscaleState::default(), &input, 2, |d, t| progress.push((d, t))).unwrap();

        assert_eq!(out.dimensions(), ((TILE + 30) * 2, 80));
        assert_eq!(progress, [(0, 2), (1, 2), (2, 2)]);
        assert_eq!(out.get_pixel(10, 10).0[3], 0);
        // A flat color stays that color, on both sides of the tile border.
        for x in [TILE * 2 - 1, TILE * 2] {
            let [r, g, b, a] = out.get_pixel(x, 40).0;
            assert!(r.abs_diff(120) < 8 && g.abs_diff(80) < 8 && b.abs_diff(40) < 8, "{r} {g} {b}");
            assert_eq!(a, 255);
        }
    }

    #[test]
    fn rejects_bad_requests() {
        assert!(validate(10, 10, 3).is_err());
        assert!(validate(20_000, 20_000, 4).is_err());
        assert!(validate(1000, 1000, 4).is_ok());
    }

    /// Compares with PyTorch's output for the same input, when both are given.
    #[test]
    fn matches_the_reference_implementation() {
        let (Ok(input), Ok(reference)) = (
            std::env::var("UNBAGRND_TEST_UPSCALE_INPUT"),
            std::env::var("UNBAGRND_TEST_UPSCALE_REF"),
        ) else {
            return;
        };
        let input = image::open(input).unwrap().to_rgba8();
        let reference = image::open(reference).unwrap().to_rgba8();
        let out = upscale(&UpscaleState::default(), &input, 4, |_, _| {}).unwrap();
        assert_eq!(out.dimensions(), reference.dimensions());
        let diff: u64 = out
            .as_raw()
            .iter()
            .zip(reference.as_raw())
            .map(|(a, b)| u64::from(a.abs_diff(*b)))
            .sum();
        let mean = diff as f64 / out.as_raw().len() as f64;
        eprintln!("mean absolute difference from reference: {mean:.3}");
        assert!(mean < 1.0, "{mean}");
    }
}
