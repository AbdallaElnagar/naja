package app.naja;

import android.content.SharedPreferences;
import android.os.Bundle;
import android.webkit.WebStorage;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NajaSystemPlugin.class);
        super.onCreate(savedInstanceState);
        // One-time purge per app version: a WebView service worker from a
        // previous release can keep serving its cached shell forever, so the
        // new UI never appears even though the live site is current.
        SharedPreferences prefs = getSharedPreferences("naja", MODE_PRIVATE);
        if (prefs.getInt("cachePurgedFor", 0) < 17) {
            try {
                WebView webView = getBridge().getWebView();
                if (webView != null) {
                    webView.clearCache(true);
                    webView.clearHistory();
                }
                WebStorage.getInstance().deleteAllData();
            } catch (Exception ignored) {}
            prefs.edit().putInt("cachePurgedFor", 17).apply();
        }
        // Channels must exist before any alert is scheduled, and creating them
        // must not wait on the web layer or the plugin bridge answering.
        NotificationChannels.createAll(this);
        // A launcher can keep a stale widget binding after an app update and
        // show an empty box; opening the app redraws every widget kind.
        PrayerWidgetProvider.refreshAll(this);
    }
}
