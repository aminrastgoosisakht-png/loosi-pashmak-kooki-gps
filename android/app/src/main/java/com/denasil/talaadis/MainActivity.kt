package com.denasil.talaadis

import android.app.Activity
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.view.ViewGroup
import android.graphics.Color

class MainActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    window.statusBarColor = Color.rgb(9,9,9)
    window.navigationBarColor = Color.rgb(9,9,9)
    val web = WebView(this)
    web.layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    web.settings.javaScriptEnabled = true
    web.settings.domStorageEnabled = true
    web.settings.allowFileAccess = false
    web.webViewClient = WebViewClient()
    web.webChromeClient = WebChromeClient()
    web.loadUrl("file:///android_asset/index.html")
    setContentView(web)
  }
  @Deprecated("Deprecated in Android")
  override fun onBackPressed() {
    val web = (window.decorView as ViewGroup).getChildAt(0) as? WebView
    if (web?.canGoBack() == true) web.goBack() else super.onBackPressed()
  }
}
