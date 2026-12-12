package ch.azmo.pravalegko

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

// Права Легко — enveloppe Android de l'application web.
// Le site est copié dans l'app (dossier assets/www) et servi hors ligne
// à l'adresse https://appassets.androidplatform.net/assets/www/.
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private lateinit var billing: Billing

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        web.setBackgroundColor(0xFF160B1F.toInt())
        setContentView(web)

        // marges pour la barre d'état et la barre de navigation (affichage bord à bord)
        ViewCompat.setOnApplyWindowInsetsListener(web) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
            v.setPadding(b.left, b.top, b.right, b.bottom)
            insets
        }

        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
        }

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)

            // les liens externes s'ouvrent dans le navigateur
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (url.host == "appassets.androidplatform.net") return false
                startActivity(Intent(Intent.ACTION_VIEW, url))
                return true
            }
        }

        billing = Billing(this) { json -> runOnUiThread { web.evaluateJavascript("window.PAY&&PAY.native($json)", null) } }
        web.addJavascriptInterface(Bridge(), "AndroidIAP")

        val start = "https://appassets.androidplatform.net/assets/www/index.html"
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(web, "window.PRAVA_NATIVE=true;window.PRAVA_OS='android';", setOf("*"))
            web.loadUrl(start)
        } else {
            web.loadUrl("$start?native=android")
        }
        billing.start()
    }

    // messages envoyés par la page : {ready}, {buy: id}, {restore}
    inner class Bridge {
        @JavascriptInterface
        fun postMessage(json: String) {
            runOnUiThread { billing.handle(json) }
        }
    }

    override fun onResume() {
        super.onResume()
        billing.refresh()
    }

    override fun onDestroy() {
        billing.end()
        web.destroy()
        super.onDestroy()
    }
}
