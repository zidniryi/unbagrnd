//! Android-only Google services: AdMob ads (`AdsPlugin.kt`) and Play's in-app
//! update prompt (`UpdatePlugin.kt`). The commands exist on every platform so
//! the frontend can call them; on desktop they do nothing.

use tauri::AppHandle;

#[cfg(target_os = "android")]
mod android {
    use tauri::{
        plugin::{Builder, PluginHandle, TauriPlugin},
        Manager, Runtime,
    };

    pub struct Ads<R: Runtime>(pub PluginHandle<R>);
    pub struct Update<R: Runtime>(pub PluginHandle<R>);

    pub fn ads<R: Runtime>() -> TauriPlugin<R> {
        Builder::new("ads")
            .setup(|app, api| {
                let handle = api.register_android_plugin("com.unbagrnd.app", "AdsPlugin")?;
                app.manage(Ads(handle));
                Ok(())
            })
            .build()
    }

    pub fn update<R: Runtime>() -> TauriPlugin<R> {
        Builder::new("update")
            .setup(|app, api| {
                let handle = api.register_android_plugin("com.unbagrnd.app", "UpdatePlugin")?;
                app.manage(Update(handle));
                Ok(())
            })
            .build()
    }
}

#[cfg(target_os = "android")]
pub use android::{ads, update};

#[cfg(target_os = "android")]
async fn run_ads(app: &AppHandle, command: &str) -> Result<serde_json::Value, String> {
    use tauri::Manager;
    app.state::<android::Ads<tauri::Wry>>()
        .0
        .run_mobile_plugin_async::<serde_json::Value>(command, ())
        .await
        .map_err(|e| e.to_string())
}

/// Gathers ad consent, then shows the banner and preloads an interstitial.
#[tauri::command]
pub async fn start_ads(app: AppHandle) -> Result<(), String> {
    #[cfg(target_os = "android")]
    run_ads(&app, "start").await?;
    let _ = app;
    Ok(())
}

/// Marks a natural pause, where an interstitial may be shown.
#[tauri::command]
pub async fn ad_break(app: AppHandle) -> Result<(), String> {
    #[cfg(target_os = "android")]
    run_ads(&app, "adBreak").await?;
    let _ = app;
    Ok(())
}

/// Whether the user must be offered a way to change their ad consent.
#[tauri::command]
pub async fn ad_privacy_required(app: AppHandle) -> Result<bool, String> {
    #[cfg(target_os = "android")]
    return Ok(run_ads(&app, "privacyStatus").await?["required"] == true);
    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        Ok(false)
    }
}

#[tauri::command]
pub async fn ad_privacy_options(app: AppHandle) -> Result<(), String> {
    #[cfg(target_os = "android")]
    run_ads(&app, "privacyOptions").await?;
    let _ = app;
    Ok(())
}

/// Shows Play's update screen when a newer version is published.
#[tauri::command]
pub async fn check_play_update(app: AppHandle) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        app.state::<android::Update<tauri::Wry>>()
            .0
            .run_mobile_plugin_async::<serde_json::Value>("check", ())
            .await
            .map_err(|e| e.to_string())?;
    }
    let _ = app;
    Ok(())
}
