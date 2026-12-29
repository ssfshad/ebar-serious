package bd.ami.ebarserious;

import android.content.Context;
import com.google.android.gms.tasks.*;
import com.google.firebase.messaging.*;
import org.json.JSONObject;

/** Receives notifications sent through Google. With the app closed, Android shows them by itself. */
public class Push extends FirebaseMessagingService {
    static void refresh(final Context c) {
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(new OnCompleteListener<String>() {
            @Override public void onComplete(Task<String> t) {
                if (t.isSuccessful()) save(c, t.getResult(), "");
                else save(c, "", String.valueOf(t.getException()));
            }
        });
    }
    private static void save(Context c, String token, String error) {
        c.getSharedPreferences("push", 0).edit().putString("token", token).putString("error", error).apply();
    }
    @Override public void onNewToken(String token) { save(this, token, ""); }

    @Override public void onMessageReceived(RemoteMessage m) { // the app is open
        RemoteMessage.Notification n = m.getNotification();
        if (n == null) return;
        MainActivity a = MainActivity.open;
        if (a != null) a.push(String.valueOf(n.getTitle()), String.valueOf(n.getBody()), new JSONObject(m.getData()));
        else Notes.later(this, String.valueOf(n.getTitle()), String.valueOf(n.getBody()), !"quiet".equals(n.getChannelId()), 0);
    }
}
