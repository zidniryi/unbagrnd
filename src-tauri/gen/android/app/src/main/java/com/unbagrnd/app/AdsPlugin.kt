// Banner and interstitial ads (AdMob), Android only. Driven from Rust in
// `android_play.rs`. Consent is gathered with Google's UMP SDK first, and no
// ad is requested until it allows it.

package com.unbagrnd.app

import android.app.Activity
import android.os.SystemClock
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import app.tauri.annotation.Command
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform

private const val MIN_INTERSTITIAL_GAP_MS = 3 * 60 * 1000L

@TauriPlugin
class AdsPlugin(private val activity: Activity) : Plugin(activity) {
  private var webView: WebView? = null
  private var started = false
  private var adsInitialized = false
  private var interstitial: InterstitialAd? = null
  // Counted from launch, so nobody meets a full-screen ad in the first minutes.
  private var lastInterstitialAt = SystemClock.elapsedRealtime()

  private val consent: ConsentInformation by lazy {
    UserMessagingPlatform.getConsentInformation(activity)
  }

  override fun load(webView: WebView) {
    this.webView = webView
  }

  @Command
  fun start(invoke: Invoke) {
    activity.runOnUiThread {
      if (!started) {
        started = true
        consent.requestConsentInfoUpdate(
          activity,
          ConsentRequestParameters.Builder().build(),
          { UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity) { showAds() } },
          { showAds() },
        )
        // Consent from an earlier launch is enough to start right away.
        showAds()
      }
      invoke.resolve()
    }
  }

  /** A natural pause in the user's work: the only place an interstitial may appear. */
  @Command
  fun adBreak(invoke: Invoke) {
    activity.runOnUiThread {
      val ad = interstitial
      val now = SystemClock.elapsedRealtime()
      if (ad != null && now - lastInterstitialAt >= MIN_INTERSTITIAL_GAP_MS) {
        interstitial = null
        lastInterstitialAt = now
        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
          override fun onAdDismissedFullScreenContent() = loadInterstitial()
          override fun onAdFailedToShowFullScreenContent(error: AdError) = loadInterstitial()
        }
        ad.show(activity)
      } else if (ad == null && adsInitialized) {
        loadInterstitial()
      }
      invoke.resolve()
    }
  }

  @Command
  fun privacyStatus(invoke: Invoke) {
    val result = JSObject()
    result.put(
      "required",
      consent.privacyOptionsRequirementStatus ==
        ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED,
    )
    invoke.resolve(result)
  }

  @Command
  fun privacyOptions(invoke: Invoke) {
    activity.runOnUiThread {
      UserMessagingPlatform.showPrivacyOptionsForm(activity) { invoke.resolve() }
    }
  }

  private fun showAds() {
    if (adsInitialized || !consent.canRequestAds()) return
    adsInitialized = true
    MobileAds.initialize(activity) {}
    addBanner()
    loadInterstitial()
  }

  /** Puts the banner under the WebView, shrinking the page so it covers nothing. */
  private fun addBanner() {
    val page = webView ?: return
    val root = activity.findViewById<FrameLayout>(android.R.id.content)
    val metrics = activity.resources.displayMetrics
    val banner = AdView(activity)
    banner.adUnitId = activity.getString(R.string.admob_banner_id)
    banner.setAdSize(
      AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(
        activity, (metrics.widthPixels / metrics.density).toInt()
      )
    )
    val holder = FrameLayout(activity)
    holder.addView(
      banner,
      FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.WRAP_CONTENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
        Gravity.CENTER_HORIZONTAL,
      ),
    )
    root.addView(
      holder,
      FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM
      ),
    )
    // The app is edge-to-edge: keep the banner above the navigation bar.
    ViewCompat.setOnApplyWindowInsetsListener(holder) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
      view.setPadding(0, 0, 0, bars.bottom)
      insets
    }
    ViewCompat.requestApplyInsets(holder)
    holder.addOnLayoutChangeListener { view: View, _, _, _, _, _, _, _, _ ->
      val params = page.layoutParams as ViewGroup.MarginLayoutParams
      if (params.bottomMargin != view.height) {
        params.bottomMargin = view.height
        page.post { page.layoutParams = params }
      }
    }
    banner.loadAd(AdRequest.Builder().build())
  }

  private fun loadInterstitial() {
    InterstitialAd.load(
      activity,
      activity.getString(R.string.admob_interstitial_id),
      AdRequest.Builder().build(),
      object : InterstitialAdLoadCallback() {
        override fun onAdLoaded(ad: InterstitialAd) {
          interstitial = ad
        }

        override fun onAdFailedToLoad(error: LoadAdError) {
          interstitial = null
        }
      },
    )
  }
}
