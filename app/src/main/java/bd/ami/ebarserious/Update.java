package bd.ami.ebarserious;

import android.app.*;
import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import org.json.JSONObject;

/** Downloads a new version and hands it to Android, which asks the person and refuses any file not signed with our key. */
class Update {
    private static final String APK = "https://ebar.xdimension.pro.bd/Ebar-Serious.apk", TYPE = "application/vnd.android.package-archive";
    private static DownloadManager manager(Context c) { return (DownloadManager) c.getSystemService(Context.DOWNLOAD_SERVICE); }
    private static SharedPreferences saved(Context c) { return c.getSharedPreferences("update", 0); }

    static boolean start(Context c, int code) {
        try {
            long old = saved(c).getLong("id", -1);
            if (old != -1) manager(c).remove(old);
            long id = manager(c).enqueue(new DownloadManager.Request(Uri.parse(APK + "?v=" + code)).setTitle("Ebar Serious!").setMimeType(TYPE)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalFilesDir(c, null, "Ebar-Serious-" + code + ".apk"));
            saved(c).edit().putLong("id", id).putInt("code", code).apply();
            return true;
        } catch (Exception e) { android.util.Log.e("EbarSerious", "update", e); return false; }
    }

    /** {code, state: none, run, done or fail, part: 0 to 100} */
    static String progress(Context c) {
        JSONObject j = new JSONObject();
        try {
            j.put("code", saved(c).getInt("code", 0)).put("state", "none").put("part", 0);
            try (Cursor q = manager(c).query(new DownloadManager.Query().setFilterById(saved(c).getLong("id", -1)))) {
                if (q == null || !q.moveToFirst()) return j.toString();
                int s = q.getInt(q.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                long got = q.getLong(q.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)), all = q.getLong(q.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                j.put("state", s == DownloadManager.STATUS_SUCCESSFUL ? "done" : s == DownloadManager.STATUS_FAILED ? "fail" : "run").put("part", all > 0 ? got * 100 / all : 0);
            }
        } catch (Exception e) { android.util.Log.e("EbarSerious", "progress", e); }
        return j.toString();
    }

    static boolean install(Activity a) {
        try {
            Uri file = manager(a).getUriForDownloadedFile(saved(a).getLong("id", -1));
            if (file == null) return false;
            a.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(file, TYPE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
            return true;
        } catch (Exception e) { android.util.Log.e("EbarSerious", "install", e); return false; }
    }
}
