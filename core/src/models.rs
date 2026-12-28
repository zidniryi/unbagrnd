//! The catalog of background-removal models callers can choose from, plus
//! downloading and caching whichever ones they've selected.
//!
//! This is the only module in this crate that ever makes a network request,
//! and it only does so lazily: the first time a given model is actually
//! needed. Every call after that reads the cached file straight from disk.
//!
//! Unlike the rest of this crate, nothing here is tied to any particular
//! host (Tauri app, HTTP server, CLI, ...): every function takes the
//! model-cache directory and a progress callback explicitly, so callers
//! decide where models live and how (or whether) to surface progress.

use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use futures_util::StreamExt;
use serde::Serialize;
use sha2::{Digest, Sha256};
use tokio::io::AsyncWriteExt;

/// The client used for the one-time model download.
///
/// On every platform except Android this is just `reqwest`'s defaults
/// (OS-native certificate verification). On Android it's built with a
/// bundled Mozilla root store instead - see the comment on the
/// `target_os = "android"` dependencies in Cargo.toml for why.
fn http_client() -> &'static reqwest::Client {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        let builder = reqwest::Client::builder();

        #[cfg(target_os = "android")]
        let builder = {
            let mut roots = rustls::RootCertStore::empty();
            roots.extend(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
            let tls_config = rustls::ClientConfig::builder_with_provider(std::sync::Arc::new(
                rustls::crypto::aws_lc_rs::default_provider(),
            ))
            .with_safe_default_protocol_versions()
            .expect("rustls default protocol versions are always valid")
            .with_root_certificates(roots)
            .with_no_client_auth();
            builder.use_preconfigured_tls(tls_config)
        };

        builder.build().expect("failed to build the HTTP client")
    })
}

/// How a model's raw output tensor should be turned into an alpha mask.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum OutputMode {
    /// A single-channel prediction: min-max normalize it directly into an
    /// alpha mask. Used by every matting-style model (U2-Net, Silueta,
    /// IS-Net, BiRefNet).
    Alpha,
    /// A multi-class segmentation (background / upper cloth / lower cloth /
    /// full-body cloth): take the argmax per pixel and treat anything that
    /// isn't the background class as foreground. Used by U2-Net's cloth
    /// segmentation model, which classifies garment regions rather than
    /// predicting a single soft matte.
    ClothSegAnyForeground,
    /// Several candidate masks `(1, N, H, W)`, already probabilities, plus
    /// a ranking score `(1, N)` as the second output: keep the
    /// best-scoring mask as is. Used by BEN3.
    BestHypothesis,
}

/// Static description of one selectable background-removal model.
pub struct ModelSpec {
    /// Stable identifier used by callers (frontend, API request bodies,
    /// settings.json, ...).
    pub key: &'static str,
    pub display_name: &'static str,
    pub description: &'static str,
    file_name: &'static str,
    url: &'static str,
    pub size_bytes: u64,
    sha256: &'static str,
    /// The model's expected square input resolution.
    pub input_size: u32,
    /// Per-channel (R, G, B) normalization mean.
    pub mean: [f32; 3],
    /// Per-channel (R, G, B) normalization std-dev.
    pub std: [f32; 3],
    /// Scale pixels by a fixed 255 (the BEN models) rather than by the
    /// image's brightest channel value (`rembg`'s convention, used by the
    /// rest).
    pub fixed_scale: bool,
    /// Whether the raw output needs a sigmoid applied before normalizing
    /// (BiRefNet outputs logits; the U2-Net/IS-Net family doesn't).
    pub apply_sigmoid: bool,
    pub output_mode: OutputMode,
}

/// Most models are re-hosted ONNX release assets of
/// `developersharif/bgremover-app` - the same weights the popular `rembg`
/// Python tool uses (U2-Net, IS-Net, BiRefNet, Silueta), each
/// MIT/Apache-licensed, with input size and normalization taken from
/// `rembg`'s own session implementations.
///
/// BEN2 and BEN3 come from their authors' Hugging Face repositories
/// (`PramaLLC`, MIT), pinned to a commit; preprocessing follows the authors'
/// inference code. BEN3's encoder has the DINOv3 architecture, so Meta's
/// DINOv3 License may apply to it as well. Only BEN3's open generator is
/// published; the fusion network of the commercial model is not.
pub const MODELS: &[ModelSpec] = &[
    ModelSpec {
        key: "silueta",
        display_name: "Silueta",
        description: "Default — fastest, smallest download, general use",
        file_name: "silueta.onnx",
        url: "https://github.com/developersharif/bgremover-app/releases/download/silueta/silueta.onnx",
        size_bytes: 44_173_029,
        sha256: "75da6c8d2f8096ec743d071951be73b4a8bc7b3e51d9a6625d63644f90ffeedb",
        input_size: 320,
        mean: [0.485, 0.456, 0.406],
        std: [0.229, 0.224, 0.225],
        fixed_scale: false,
        apply_sigmoid: false,
        output_mode: OutputMode::Alpha,
    },
    ModelSpec {
        key: "u2net",
        display_name: "U2-Net",
        description: "General use, higher accuracy than Silueta",
        file_name: "u2net.onnx",
        url: "https://github.com/developersharif/bgremover-app/releases/download/u2net/u2net.onnx",
        size_bytes: 175_997_641,
        sha256: "8d10d2f3bb75ae3b6d527c77944fc5e7dcd94b29809d47a739a7a728a912b491",
        input_size: 320,
        mean: [0.485, 0.456, 0.406],
        std: [0.229, 0.224, 0.225],
        fixed_scale: false,
        apply_sigmoid: false,
        output_mode: OutputMode::Alpha,
    },
    ModelSpec {
        key: "birefnet-general-lite",
        display_name: "BiRefNet (General, Lite)",
        description: "General use, newer architecture, cleaner edges and hair detail",
        file_name: "BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx",
        url: "https://github.com/developersharif/bgremover-app/releases/download/birefnet-general-lite/BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx",
        size_bytes: 224_005_088,
        sha256: "5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333",
        input_size: 1024,
        mean: [0.485, 0.456, 0.406],
        std: [0.229, 0.224, 0.225],
        fixed_scale: false,
        apply_sigmoid: true,
        output_mode: OutputMode::Alpha,
    },
    ModelSpec {
        key: "u2net_human_seg",
        display_name: "U2-Net (Human)",
        description: "Portraits and people",
        file_name: "u2net_human_seg.onnx",
        url: "https://github.com/developersharif/bgremover-app/releases/download/u2net_human_seg/u2net_human_seg.onnx",
        size_bytes: 175_997_641,
        sha256: "01eb6a29a5c4d8edb30b56adad9bb3a2a0535338e480724a213e0acfd2d1c73c",
        input_size: 320,
        mean: [0.485, 0.456, 0.406],
        std: [0.229, 0.224, 0.225],
        fixed_scale: false,
        apply_sigmoid: false,
        output_mode: OutputMode::Alpha,
    },
    ModelSpec {
        key: "u2net_cloth_seg",
        display_name: "U2-Net (Cloth)",
        description: "Clothing / garment parsing (keeps all detected garment regions)",
        file_name: "u2net_cloth_seg.onnx",
        url: "https://github.com/developersharif/bgremover-app/releases/download/u2net_cloth_seg/u2net_cloth_seg.onnx",
        size_bytes: 176_194_565,
        sha256: "6d2cbc27bfbdc989e1fd325656d65902ecc6a3ccbe94b2d3655ec114efcb128e",
        input_size: 768,
        mean: [0.485, 0.456, 0.406],
        std: [0.229, 0.224, 0.225],
        fixed_scale: false,
        apply_sigmoid: false,
        output_mode: OutputMode::ClothSegAnyForeground,
    },
    ModelSpec {
        key: "isnet-anime",
        display_name: "IS-Net (Anime)",
        description: "Anime and illustration characters",
        file_name: "isnet-anime.onnx",
        url: "https://github.com/developersharif/bgremover-app/releases/download/isnet-anime/isnet-anime.onnx",
        size_bytes: 176_069_933,
        sha256: "f15622d853e8260172812b657053460e20806f04b9e05147d49af7bed31a6e99",
        input_size: 1024,
        mean: [0.485, 0.456, 0.406],
        std: [1.0, 1.0, 1.0],
        fixed_scale: false,
        apply_sigmoid: false,
        output_mode: OutputMode::Alpha,
    },
    ModelSpec {
        key: "ben2",
        display_name: "BEN2",
        description: "Detailed edges and hair, slower than the small models",
        file_name: "BEN2_Base.onnx",
        url: "https://huggingface.co/PramaLLC/BEN2/resolve/e48a20765fb421d19dcdb0bf3cc61e802ca5ec8f/BEN2_Base.onnx",
        size_bytes: 222_932_053,
        sha256: "22cea62108ff53b7ccc20f7a008bf30494228d84b1687f29ecbe76936a998101",
        input_size: 1024,
        // Same normalization as the PyTorch model's own inference code;
        // the exported graph does not include it.
        mean: [0.485, 0.456, 0.406],
        std: [0.229, 0.224, 0.225],
        fixed_scale: true,
        apply_sigmoid: false,
        output_mode: OutputMode::Alpha,
    },
    ModelSpec {
        key: "ben3",
        display_name: "BEN3",
        description: "Newest BEN model, detailed cutouts, largest download",
        file_name: "ben3.onnx",
        url: "https://huggingface.co/PramaLLC/BEN3/resolve/65375e59851e9ce58ca5033bfa44f4ff75aa00d5/ben3.onnx",
        size_bytes: 431_727_379,
        sha256: "a8aee342cb7742e95cf1a3251201608e0978701c6ddc39598ca1b6fce7ccd4f3",
        input_size: 1024,
        // The exported graph applies ImageNet normalization itself.
        mean: [0.0, 0.0, 0.0],
        std: [1.0, 1.0, 1.0],
        fixed_scale: true,
        apply_sigmoid: false,
        output_mode: OutputMode::BestHypothesis,
    },
];

pub const DEFAULT_MODEL_KEY: &str = "silueta";

pub fn find_model(key: &str) -> Option<&'static ModelSpec> {
    MODELS.iter().find(|m| m.key == key)
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelInfo {
    pub key: &'static str,
    pub display_name: &'static str,
    pub description: &'static str,
    pub size_bytes: u64,
    pub downloaded: bool,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelDownloadProgress {
    pub key: String,
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
}

pub fn model_file_path(models_dir: &Path, spec: &ModelSpec) -> PathBuf {
    models_dir.join(spec.file_name)
}

pub fn is_downloaded(models_dir: &Path, spec: &ModelSpec) -> bool {
    model_file_path(models_dir, spec)
        .metadata()
        .map(|m| m.is_file() && m.len() == spec.size_bytes)
        .unwrap_or(false)
}

pub fn list_models(models_dir: &Path) -> Vec<ModelInfo> {
    MODELS
        .iter()
        .map(|spec| ModelInfo {
            key: spec.key,
            display_name: spec.display_name,
            description: spec.description,
            size_bytes: spec.size_bytes,
            downloaded: is_downloaded(models_dir, spec),
        })
        .collect()
}

/// Ensures the given model is present in `models_dir`, downloading and
/// checksum-verifying it if it isn't. Calls `on_progress` as the download
/// proceeds (throttled to roughly 10/sec, plus once on completion) so
/// callers can surface it however fits their host (a Tauri event, a log
/// line, nothing at all).
///
/// Safe to call every time inference is needed: if the model is already
/// cached, this does nothing but a metadata check and returns immediately.
pub async fn ensure_model(
    models_dir: &Path,
    spec: &ModelSpec,
    mut on_progress: impl FnMut(ModelDownloadProgress),
) -> Result<PathBuf, String> {
    let final_path = model_file_path(models_dir, spec);
    if is_downloaded(models_dir, spec) {
        return Ok(final_path);
    }

    tokio::fs::create_dir_all(models_dir)
        .await
        .map_err(|e| format!("could not create the models directory: {e}"))?;

    let tmp_path = models_dir.join(format!("{}.part", spec.file_name));

    let response = http_client()
        .get(spec.url)
        .send()
        .await
        .map_err(|e| format!("model download failed: {e}"))?;
    if !response.status().is_success() {
        return Err(format!(
            "model download failed: server returned HTTP {}",
            response.status()
        ));
    }
    let total_bytes = response.content_length().unwrap_or(spec.size_bytes);

    let mut file = tokio::fs::File::create(&tmp_path)
        .await
        .map_err(|e| format!("could not create the model file: {e}"))?;

    let mut hasher = Sha256::new();
    let mut downloaded_bytes: u64 = 0;
    let mut stream = response.bytes_stream();
    let mut last_emit = std::time::Instant::now();

    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| format!("model download failed: {e}"))?;
        hasher.update(&chunk);
        file.write_all(&chunk)
            .await
            .map_err(|e| format!("could not write the model file: {e}"))?;
        downloaded_bytes += chunk.len() as u64;

        if last_emit.elapsed().as_millis() >= 100 || downloaded_bytes == total_bytes {
            last_emit = std::time::Instant::now();
            on_progress(ModelDownloadProgress {
                key: spec.key.to_string(),
                downloaded_bytes,
                total_bytes,
            });
        }
    }
    file.flush()
        .await
        .map_err(|e| format!("could not write the model file: {e}"))?;
    drop(file);

    let digest = hex::encode(hasher.finalize());
    if digest != spec.sha256 {
        let _ = tokio::fs::remove_file(&tmp_path).await;
        return Err(format!(
            "downloaded model failed checksum verification (expected {}, got {digest}); \
             the download may have been corrupted or interrupted, please try again",
            spec.sha256
        ));
    }

    tokio::fs::rename(&tmp_path, &final_path)
        .await
        .map_err(|e| format!("could not finalize the model file: {e}"))?;

    Ok(final_path)
}

/// Deletes a cached model file, if present, freeing its disk space.
pub async fn clear_model(models_dir: &Path, spec: &ModelSpec) -> Result<(), String> {
    let path = model_file_path(models_dir, spec);
    if path.exists() {
        tokio::fs::remove_file(&path)
            .await
            .map_err(|e| format!("could not remove cached model: {e}"))?;
    }
    Ok(())
}
