package bd.ami.ebarserious;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.webkit.*;

public class MainActivity extends Activity {
    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private static final String PERM = "android.permission.POST_NOTIFICATIONS";

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        channels();
        Push.refresh(this);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);
        s.setTextZoom(Math.min(s.getTextZoom(), 125));
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return open(url); }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        web.loadUrl("file:///android_asset/index.html");
    }

    /** Links go to the phone's own browser or app, never inside this window. */
    private boolean open(String url) {
        if (url.startsWith("https://") || url.startsWith("http://")) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (ActivityNotFoundException ignored) { }
        }
        return true;
    }

    private void channels() {
        if (Build.VERSION.SDK_INT < 26) return;
        try { // written this way because the build tools here know only older Android versions
            Class<?> c = Class.forName("android.app.NotificationChannel");
            Object nm = getSystemService(NOTIFICATION_SERVICE);
            Object loud = c.getConstructor(String.class, CharSequence.class, int.class).newInstance("loud", "শব্দসহ", 4);
            c.getMethod("enableVibration", boolean.class).invoke(loud, true);
            Object quiet = c.getConstructor(String.class, CharSequence.class, int.class).newInstance("quiet", "নীরব", 2);
            nm.getClass().getMethod("createNotificationChannel", c).invoke(nm, loud);
            nm.getClass().getMethod("createNotificationChannel", c).invoke(nm, quiet);
        } catch (Exception e) { android.util.Log.e("EbarSerious", "channels", e); }
    }

    private class Bridge {
        @JavascriptInterface public void notify(final String t, final String b, final boolean loud, int wait) {
            Notes.later(MainActivity.this, t, b, loud, Math.max(0, Math.min(wait, 60000)));
        }
        @JavascriptInterface public void allow() {
            ui.post(new Runnable() { public void run() {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(PERM) != 0) requestPermissions(new String[]{PERM}, 1);
            } });
        }
        @JavascriptInterface public String status() { return Phone.status(MainActivity.this); }
        @JavascriptInterface public void battery() {
            ui.post(new Runnable() { public void run() { Phone.battery(MainActivity.this); } });
        }
        @JavascriptInterface public void autostart() {
            ui.post(new Runnable() { public void run() { Phone.autostart(MainActivity.this); } });
        }
        @JavascriptInterface public void copy(final String t) {
            ui.post(new Runnable() { public void run() { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("code", t)); } });
        }
        @JavascriptInterface public void settings() {
            ui.post(new Runnable() { public void run() {
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            } });
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("goBack()", new ValueCallback<String>() {
            public void onReceiveValue(String r) { if (!"true".equals(r)) moveTaskToBack(true); }
        });
    }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
