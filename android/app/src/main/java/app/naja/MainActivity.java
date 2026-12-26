package app.naja;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.widget.Toast;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int TEST_PERMISSION_REQUEST = 9001;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NajaSystemPlugin.class);
        super.onCreate(savedInstanceState);
        // Channels must exist before any alert is scheduled, and creating them
        // must not wait on the web layer or the plugin bridge answering.
        NotificationChannels.createAll(this);
        // Debug (test) builds only: prove on the device itself that this exact
        // build is the one installed, that the channels exist, and whether the
        // test notification was actually posted. Release builds never do this.
        boolean debuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (debuggable) {
            Toast.makeText(this, "naja test build v15: channels created", Toast.LENGTH_LONG).show();
            Log.i("NajaTest", "test build v15 launched, channels created");
            if (Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                            != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(
                        new String[]{Manifest.permission.POST_NOTIFICATIONS},
                        TEST_PERMISSION_REQUEST);
            }
            new Handler(Looper.getMainLooper()).postDelayed(this::postTestWithProof, 5000);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == TEST_PERMISSION_REQUEST
                && grantResults.length > 0
                && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            new Handler(Looper.getMainLooper()).postDelayed(this::postTestWithProof, 2000);
        }
    }

    private void postTestWithProof() {
        String adhanChannel = NotificationChannels.channelId(
                "adhan", NotificationChannels.choice(this, "adhan"));
        boolean posted = NotificationChannels.postTest(this, adhanChannel, "أذان الصلاة (تجربة)");
        boolean enabled = NotificationManagerCompat.from(this).areNotificationsEnabled();
        int importance = -1;
        NotificationManager manager =
                (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            NotificationChannel channel = manager.getNotificationChannel(adhanChannel);
            if (channel != null) importance = channel.getImportance();
        }
        String proof = "naja test v15: posted=" + posted
                + " enabled=" + enabled + " channelImportance=" + importance;
        Log.i("NajaTest", proof);
        Toast.makeText(this, proof, Toast.LENGTH_LONG).show();
    }
}
