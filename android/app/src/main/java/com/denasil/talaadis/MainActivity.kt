package com.denasil.talaadis

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.speech.RecognizerIntent
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.view.ViewGroup
import android.graphics.Color
import android.widget.Toast
import org.json.JSONObject
import java.util.Locale

class MainActivity : Activity() {
  private var webView: WebView? = null
  private val speechRequestCode = 701

  inner class SpeechBridge {
    @JavascriptInterface
    fun start() {
      runOnUiThread {
        try {
          val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fa-IR")
            putExtra(RecognizerIntent.EXTRA_PROMPT, "فرمان خود را برای دستیار مطب Dr Sadri Dental Clinic بیان کنید")
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
          }
          startActivityForResult(intent, speechRequestCode)
        } catch (_: Exception) {
          Toast.makeText(this@MainActivity, "سرویس تشخیص گفتار روی این گوشی در دسترس نیست.", Toast.LENGTH_LONG).show()
        }
      }
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    window.statusBarColor = Color.rgb(255,240,246)
    window.navigationBarColor = Color.rgb(255,240,246)
    val web = WebView(this)
    webView = web
    web.layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    web.settings.javaScriptEnabled = true
    web.settings.domStorageEnabled = true
    web.settings.allowFileAccess = true
    web.addJavascriptInterface(SpeechBridge(), "AndroidSpeech")
    web.webViewClient = WebViewClient()
    web.webChromeClient = WebChromeClient()
    web.loadUrl("file:///android_asset/index.html")
    setContentView(web)
  }

  @Deprecated("Deprecated in Android")
  override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    super.onActivityResult(requestCode, resultCode, data)
    if (requestCode == speechRequestCode && resultCode == Activity.RESULT_OK) {
      val spoken = data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull() ?: return
      val safe = JSONObject.quote(spoken)
      webView?.evaluateJavascript("window.onNativeSpeechResult && window.onNativeSpeechResult($safe);", null)
    }
  }

  @Deprecated("Deprecated in Android")
  override fun onBackPressed() {
    val web = (window.decorView as ViewGroup).getChildAt(0) as? WebView
    if (web?.canGoBack() == true) web.goBack() else super.onBackPressed()
  }
}
