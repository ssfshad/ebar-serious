package bd.ami.ebarserious;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import org.json.JSONObject;

/** Reads the phone settings that can block notifications, and opens the pages that change them. */
class Phone {
    /** Calls a newer Android method by name; gives back other when this phone does not have it. */
    private static Object ask(Object o, String method, Object other) {
        try { return o.getClass().getMethod(method).invoke(o); } catch (Exception e) { return other; }
    }
    private static int importance(Object nm, String id) {
        try { Object ch = nm.getClass().getMethod("getNotificationChannel", String.class).invoke(nm, id); return (Integer) ask(ch, "getImportance", -1); }
        catch (Exception e) { return -1; }
    }

    static String status(Context c) {
        JSONObject j = new JSONObject();
        try {
            Object nm = c.getSystemService(Context.NOTIFICATION_SERVICE);
            SharedPreferences t = c.getSharedPreferences("test", 0);
            j.put("phone", Build.MANUFACTURER + " " + Build.MODEL + ", Android " + Build.VERSION.RELEASE);
            android.content.pm.PackageInfo me = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            j.put("version", me.versionName).put("code", me.versionCode);
            j.put("notes", ask(nm, "areNotificationsEnabled", true));
            j.put("loud", importance(nm, "loud"));
            j.put("free", ((PowerManager) c.getSystemService(Context.POWER_SERVICE)).isIgnoringBatteryOptimizations(c.getPackageName()));
            j.put("limited", ask(c.getSystemService(Context.ACTIVITY_SERVICE), "isBackgroundRestricted", false));
            j.put("exact", ask(c.getSystemService(Context.ALARM_SERVICE), "canScheduleExactAlarms", true));
            SharedPreferences p = c.getSharedPreferences("push", 0);
            j.put("token", p.getString("token", "")).put("pushError", p.getString("error", ""));
            j.put("due", t.getLong("due", 0)).put("got", t.getLong("got", 0));
        } catch (Exception e) { android.util.Log.e("EbarSerious", "status", e); }
        return j.toString();
    }

    private static boolean open(Activity a, Intent i) {
        try { a.startActivity(i); return true; } catch (Exception e) { return false; } // page missing or not allowed on this phone
    }
    private static void details(Activity a) { open(a, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + a.getPackageName()))); }

    static void battery(Activity a) {
        if (!open(a, new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + a.getPackageName())))) details(a);
    }

    private static final String[][] AUTOSTART = {
        {"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"},
        {"com.oplus.safecenter", "com.oplus.safecenter.startupapp.view.StartupAppListActivity"},
        {"com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"},
        {"com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity"},
        {"com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"},
        {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"},
        {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"},
        {"com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
        {"com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
        {"com.transsion.phonemaster", "com.cyin.himgr.autostart.AutoStartActivity"},
    };
    static void autostart(Activity a) {
        for (String[] p : AUTOSTART) if (open(a, new Intent().setComponent(new ComponentName(p[0], p[1])))) return;
        details(a);
    }
}
