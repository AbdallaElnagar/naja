package app.naja;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NajaSystemPlugin.class);
        super.onCreate(savedInstanceState);
        // Channels must exist before any alert is scheduled, and creating them
        // must not wait on the web layer or the plugin bridge answering.
        NotificationChannels.createAll(this);
        // A launcher can keep a stale widget binding after an app update and
        // show an empty box; opening the app redraws every widget kind.
        PrayerWidgetProvider.refreshAll(this);
    }
}
