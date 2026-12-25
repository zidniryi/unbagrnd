// Asks Google Play whether a newer version is published and, if so, shows
// Play's own update screen. Does nothing for a build not installed from Play.

package com.unbagrnd.app

import android.app.Activity
import app.tauri.annotation.Command
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.UpdateAvailability

private const val UPDATE_REQUEST = 7001

@TauriPlugin
class UpdatePlugin(private val activity: Activity) : Plugin(activity) {
  @Command
  fun check(invoke: Invoke) {
    val manager = AppUpdateManagerFactory.create(activity)
    manager.appUpdateInfo.addOnSuccessListener { info ->
      val available = info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE ||
        info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS
      if (available && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)) {
        manager.startUpdateFlowForResult(
          info, activity, AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build(), UPDATE_REQUEST
        )
      }
      invoke.resolve()
    }.addOnFailureListener { invoke.resolve() }
  }
}
