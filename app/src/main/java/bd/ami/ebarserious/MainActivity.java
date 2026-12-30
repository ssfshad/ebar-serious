package bd.ami.ebarserious;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.webkit.*;
import androidx.webkit.WebViewAssetLoader;
import java.io.OutputStream;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private static final String HOME = "https://appassets.androidplatform.net/assets/index.html";
    static MainActivity open; // set only while the app is on screen
    private String pending = "";
    private static final String PERM = "android.permission.POST_NOTIFICATIONS";

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        channels();
        Push.refresh(this);
        final WebViewAssetLoader files = new WebViewAssetLoader.Builder().addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);
        s.setTextZoom(Math.min(s.getTextZoom(), 125));
        s.setAllowFileAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return files.shouldInterceptRequest(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return url.equals(HOME) ? false : open(url); }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        web.loadUrl(HOME);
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

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); web.evaluateJavascript("launched()", null); }
    @Override protected void onResume() { super.onResume(); open = this; }
    @Override protected void onPause() { open = null; super.onPause(); }

    /** A notification that arrived while the app is on screen. */
    void push(final String t, final String b, final JSONObject d) {
        ui.post(new Runnable() { public void run() { web.evaluateJavascript("onPush(" + JSONObject.quote(t) + "," + JSONObject.quote(b) + "," + d + ")", null); } });
    }

    @Override protected void onActivityResult(int code, int ok, Intent i) {
        if (code != 2 || ok != RESULT_OK || i == null || i.getData() == null) return;
        String note = "সেভ হয়েছে";
        try (OutputStream o = getContentResolver().openOutputStream(i.getData())) { o.write(pending.getBytes("UTF-8")); }
        catch (Exception e) { note = "সেভ হয়নি"; }
        pending = ""; web.evaluateJavascript("toast(" + JSONObject.quote(note) + ")", null);
    }

    private class Bridge {
        /** Why the app was opened: a tapped notification or a reset link. Each is given once. */
        @JavascriptInterface public String launch() {
            JSONObject j = new JSONObject(); Intent i = getIntent();
            try {
                if (i.getData() != null && "ebar".equals(i.getData().getScheme())) j.put("reset", i.getData().getLastPathSegment());
                else if (i.getStringExtra("go") != null) j.put("go", i.getStringExtra("go")).put("room", i.getStringExtra("room"));
            } catch (Exception e) { android.util.Log.e("EbarSerious", "launch", e); }
            setIntent(new Intent());
            return j.toString();
        }
        @JavascriptInterface public void share(final String t) {
            ui.post(new Runnable() { public void run() { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), null)); } });
        }
        @JavascriptInterface public void save(final String name, final String t) {
            ui.post(new Runnable() { public void run() {
                pending = t;
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), 2);
            } });
        }
        @JavascriptInterface public void notify(final String t, final String b, final boolean loud, int wait) {
            Notes.later(MainActivity.this, t, b, loud, Math.max(0, Math.min(wait, 60000)));
        }
        @JavascriptInterface public void allow() {
            ui.post(new Runnable() { public void run() {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(PERM) != 0) requestPermissions(new String[]{PERM}, 1);
            } });
        }
        @JavascriptInterface public boolean update(int code) { return Update.start(MainActivity.this, code); }
        @JavascriptInterface public String progress() { return Update.progress(MainActivity.this); }
        @JavascriptInterface public boolean install() { return Update.install(MainActivity.this); }
        @JavascriptInterface public String status() { return Phone.status(MainActivity.this); }
        @JavascriptInterface public void battery() {
            ui.post(new Runnable() { public void run() { Phone.battery(MainActivity.this); } });
        }
        @JavascriptInterface public void autostart() {
            ui.post(new Runnable() { public void run() { Phone.autostart(MainActivity.this); } });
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
