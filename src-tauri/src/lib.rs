#[cfg(target_os = "android")]
mod android_gallery;
mod android_play;
mod background;
mod clipboard;
mod commands;
mod frame;
mod matte;
mod models;
mod refine;
mod settings;
mod system_usage;

use commands::{BackgroundImageState, BatchCancelState, LastResultState};
use system_usage::SystemUsageState;
use unbagrnd_core::bg_remove::InferenceState;
use unbagrnd_core::upscale::UpscaleState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init());
    #[cfg(target_os = "android")]
    {
        builder = builder
            .plugin(android_gallery::init())
            .plugin(android_play::ads())
            .plugin(android_play::update());
    }
    builder
        .manage(InferenceState::new())
        .manage(UpscaleState::default())
        .manage(SystemUsageState::new())
        .manage(LastResultState::new())
        .manage(BatchCancelState::new())
        .manage(BackgroundImageState::default())
        .invoke_handler(tauri::generate_handler![
            commands::list_models,
            commands::get_settings,
            commands::set_selected_model,
            commands::set_theme,
            commands::set_language,
            commands::set_export_format,
            commands::download_model,
            commands::clear_model,
            commands::clear_all_models,
            commands::remove_background_single,
            commands::remove_background_batch,
            commands::expand_batch_paths,
            commands::preview_image,
            commands::set_background_image,
            commands::preview_background,
            commands::export_background,
            commands::copy_result_to_clipboard,
            commands::copy_background_to_clipboard,
            commands::paste_clipboard_image,
            commands::save_pasted_image,
            commands::preview_refine,
            commands::apply_refine,
            commands::undo_refine,
            commands::redo_refine,
            commands::export_refine,
            commands::preview_edges,
            commands::apply_edges,
            commands::export_mask,
            commands::upscale_result,
            commands::cancel_batch,
            commands::export_batch_zip,
            commands::reveal_last_export_in_gallery,
            system_usage::get_system_usage,
            android_play::start_ads,
            android_play::ad_break,
            android_play::ad_privacy_required,
            android_play::ad_privacy_options,
            android_play::check_play_update,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
