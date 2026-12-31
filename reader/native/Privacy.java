package app.jm.ui;

import android.app.*;
import android.content.*;
import android.os.*;
import android.view.*;
import android.widget.Toast;
import java.io.File;
import java.io.IOException;

// The WebView can request a change, never authorize one. The OS handles credentials.
// Keep the marker outside Capacitor storage and out of device backups.
public final class Privacy extends Application implements Application.ActivityLifecycleCallbacks,
        SharedPreferences.OnSharedPreferenceChangeListener {
    private static final String REQUEST = "jm.privacy.request", STATE = "jm.privacy.state";
    private SharedPreferences bridge;
    private File marker;
    private Activity main;
    private boolean active, enabled;
    private long grant;

    @Override public void onCreate() {
        super.onCreate();
        marker = new File(getNoBackupFilesDir(), "jm-device-lock");
        enabled = marker.exists();
        bridge = getSharedPreferences("CapacitorStorage", MODE_PRIVATE);
        bridge.edit().remove(REQUEST).apply();
        publish();
        bridge.registerOnSharedPreferenceChangeListener(this);
        registerActivityLifecycleCallbacks(this);
    }
    private boolean supported() {
        KeyguardManager km = getSystemService(KeyguardManager.class);
        return km != null && km.isDeviceSecure();
    }
    private void publish() {
        bridge.edit().putString(STATE, enabled ? "on" : supported() ? "off" : "setup").apply();
    }
    @Override public void onSharedPreferenceChanged(SharedPreferences prefs, String key) {
        if (!REQUEST.equals(key) || !prefs.contains(key)) return;
        Object value = prefs.getAll().get(key);
        prefs.edit().remove(key).apply();
        publish();
        if (!active || main == null || !main.hasWindowFocus()) return;
        if (enabled ? "disable".equals(value) : "enable".equals(value)) {
            if (!supported()) {
                Toast.makeText(main, "请先在系统设置中设置锁屏密码", Toast.LENGTH_LONG).show();
                return;
            }
            open((String)value);
        } else if (enabled && "lock".equals(value)) {
            conceal();
            open("unlock");
        }
    }
    private void open(String action) {
        active = false;
        try {
            main.startActivity(new Intent(main, Challenge.class).putExtra("action",action));
        } catch (RuntimeException ex) {
            if (enabled) main.finish();
            else {
                active = true;
                Toast.makeText(main,"暂时无法启用应用锁",Toast.LENGTH_LONG).show();
            }
        }
    }
    private void conceal() {
        main.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        main.findViewById(android.R.id.content).setVisibility(View.INVISIBLE);
    }
    boolean authorize(String action) {
        if (main == null || main.isFinishing() || main.isDestroyed()) return true; // Close an orphaned challenge. The next launch locks again.
        try {
            if ("enable".equals(action)) {
                if (!marker.createNewFile() && !marker.exists()) return false;
                enabled = true;
                main.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            } else if ("disable".equals(action)) {
                if (!marker.delete() && marker.exists()) return false;
                enabled = false;
                main.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            } else if (!"unlock".equals(action)) return false;
        } catch (IOException | SecurityException e) { return false; }
        publish();
        grant = SystemClock.elapsedRealtime()+2500;
        return true;
    }
    private boolean reader(Activity a) {
        return a.getClass().getName().equals("com.a7m3p9xv.t6qk2z8.app.MainActivity");
    }
    @Override public void onActivityCreated(Activity a, Bundle b) {
        if (!reader(a)) return;
        main = a;
        grant = 0;
        if (enabled) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }
    @Override public void onActivityResumed(Activity a) {
        if (a != main) return;
        publish();
        boolean verified = grant > SystemClock.elapsedRealtime();
        grant = 0;
        if (enabled && !verified) {
            conceal();
            open("unlock");
        } else {
            main.findViewById(android.R.id.content).setVisibility(View.VISIBLE);
            active = true;
        }
    }
    @Override public void onActivityPaused(Activity a) {
        if (a != main) return;
        active = false;
        grant = 0;
        if (enabled) conceal();
    }
    @Override public void onActivityDestroyed(Activity a) {
        if (a == main) { active = false; main = null; grant = 0; }
    }
    @Override public void onActivityStarted(Activity a) {}
    @Override public void onActivityStopped(Activity a) {}
    @Override public void onActivitySaveInstanceState(Activity a, Bundle out) {}
}
