package bd.ami.ebarserious;

import android.app.*;
import android.content.*;
import android.os.*;

/** Shows notifications. Android itself wakes this up, so it works with the app closed. */
public class Notes extends BroadcastReceiver {
    static void later(Context c, String title, String body, boolean loud, int wait) {
        if (wait == 0) { show(c, title, body, loud); return; }
        c.getSharedPreferences("test", 0).edit().putLong("due", System.currentTimeMillis() + wait).putLong("got", 0).apply();
        Intent i = new Intent(c, Notes.class).putExtra("t", title).putExtra("b", body).putExtra("l", loud);
        PendingIntent p = PendingIntent.getBroadcast(c, id(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        long at = SystemClock.elapsedRealtime() + wait;
        try { a.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, p); }
        catch (SecurityException e) { a.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, p); } // exact timing refused: may come a little late
    }

    @Override public void onReceive(Context c, Intent i) {
        c.getSharedPreferences("test", 0).edit().putLong("got", System.currentTimeMillis()).commit();
        show(c, i.getStringExtra("t"), i.getStringExtra("b"), i.getBooleanExtra("l", true));
    }

    private static int id() { return (int) (System.currentTimeMillis() & 0x7fffffff); }

    private static void show(Context c, String title, String body, boolean loud) {
        Notification.Builder n = new Notification.Builder(c);
        if (Build.VERSION.SDK_INT >= 26) {
            try { Notification.Builder.class.getMethod("setChannelId", String.class).invoke(n, loud ? "loud" : "quiet"); }
            catch (Exception e) { android.util.Log.e("EbarSerious", "channel id", e); }
        } else {
            n.setPriority(loud ? Notification.PRIORITY_HIGH : Notification.PRIORITY_LOW);
            if (loud) n.setDefaults(Notification.DEFAULT_ALL);
        }
        PendingIntent p = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        n.setSmallIcon(R.drawable.note).setContentTitle(title).setContentText(body)
            .setStyle(new Notification.BigTextStyle().bigText(body)).setContentIntent(p).setAutoCancel(true).setColor(0xFF1B1D20);
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id(), n.build());
    }
}
