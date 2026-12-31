package io.github.paolover.hermeneue;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/**
 * Mostra la versione TV di ἑρμήνευε. Prova prima quella aggiornata sul sito;
 * se manca internet usa la copia contenuta nell'app.
 */
public class MainActivity extends Activity {
    private static final String SITO = "paolover.github.io";
    private static final String COPIA = "appassets.androidplatform.net";
    private WebView web;
    private boolean pronta, locale;
    private final Handler orologio = new Handler(Looper.getMainLooper());

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xFF1C0A12);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setTextZoom(100);
        web.setWebViewClient(new Cliente());
        setContentView(web);
        web.requestFocus();
        web.loadUrl("https://" + SITO + "/hermeneue/tv/index.html?app");
        orologio.postDelayed(() -> { if (!pronta) usaCopia(); }, 9000);
    }

    private void usaCopia() {
        if (locale) return;
        locale = true;
        web.stopLoading();
        web.loadUrl("https://" + COPIA + "/tv/index.html?app");
    }

    private class Cliente extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String h = r.getUrl().getHost();
            return !SITO.equals(h) && !COPIA.equals(h);
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String h = r.getUrl().getHost();
            if (COPIA.equals(h)) {
                String p = r.getUrl().getPath().substring(1);
                String t = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "application/javascript" : "application/json";
                try { return new WebResourceResponse(t, "utf-8", getAssets().open(p)); }
                catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0])); }
            }
            if (locale && !SITO.equals(h)) return new WebResourceResponse("text/css", "utf-8", new ByteArrayInputStream(new byte[0]));
            return null;
        }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!locale && SITO.equals(r.getUrl().getHost()) && !pronta) usaCopia();
        }
        @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) {
            if (!locale && r.isForMainFrame()) usaCopia();
        }
        @Override public void onPageFinished(WebView v, String u) { orologio.postDelayed(MainActivity.this::controlla, 300); }
    }

    /** L'app è pronta solo quando i testi sono caricati davvero. */
    private void controlla() {
        if (pronta || isFinishing()) return;
        web.evaluateJavascript("window.hermState?hermState():''", s -> {
            if (s != null && s.length() > 2 && !s.contains("attesa") && !"null".equals(s)) {
                pronta = true;
                web.requestFocus();
                android.util.Log.i("hermeneue", "pronta " + (locale ? "copia" : "sito"));
            } else orologio.postDelayed(this::controlla, 300);
        });
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int c;
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_DPAD_LEFT: c = 37; break;
            case KeyEvent.KEYCODE_DPAD_UP: c = 38; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: c = 39; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: c = 40; break;
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER: case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A: case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: c = 13; break;
            case KeyEvent.KEYCODE_BACK:
                if (e.getAction() == KeyEvent.ACTION_UP)
                    web.evaluateJavascript("window.hermBack?hermBack():false", s -> { if (!"true".equals(s)) finish(); });
                return true;
            default: return super.dispatchKeyEvent(e);
        }
        if (e.getAction() == KeyEvent.ACTION_DOWN)
            web.evaluateJavascript("window.hermKey&&hermKey(" + c + "," + (e.getRepeatCount() > 0) + ");window.hermState?hermState():''", s -> android.util.Log.i("hermeneue", "stato " + s));
        return true;
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); web.requestFocus(); }
    @Override protected void onDestroy() { orologio.removeCallbacksAndMessages(null); web.destroy(); super.onDestroy(); }
}
