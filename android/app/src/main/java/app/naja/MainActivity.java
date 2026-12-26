package app.naja;

import android.content.pm.ApplicationInfo;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NajaSystemPlugin.class);
        super.onCreate(savedInstanceState);
        // Channels must exist before any alert is scheduled, and creating them
        // must not wait on the web layer or the plugin bridge answering.
        NotificationChannels.createAll(this);
        // Debug (test) builds only: prove on the device, seconds after opening
        // the app, that the adhan channel exists and its sound plays. Release
        // builds never do this.
        boolean debuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (debuggable) {
            new Handler(Looper.getMainLooper()).postDelayed(
                    () -> NotificationChannels.postTest(this, "adhan-3", "أذان الصلاة (تجربة)"), 5000);
        }
    }
}
