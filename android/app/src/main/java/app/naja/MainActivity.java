package app.naja;

import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebStorage;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /** Route a widget tap asked for, e.g. "/prayer-times". */
    public static final String EXTRA_ROUTE = "app.naja.ROUTE";
    private static final String SITE_HOST = "naja-ten.vercel.app";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NajaSystemPlugin.class);
        // Channels first, before the bridge/WebView exists: creating them
        // needs only the system service, and a bridge failure must not leave
        // adhan/azkar/wird without channels. Idempotent; repeated below and
        // on every resume.
        try { NotificationChannels.createAll(this); } catch (Exception ignored) {}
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
        try { NotificationChannels.createAll(this); } catch (Exception ignored) {}
        // A launcher can keep a stale widget binding after an app update and
        // show an empty box; opening the app redraws every widget kind.
        PrayerWidgetProvider.refreshAll(this);
        handleRoute(getIntent());
    }

    @Override
    public void onResume() {
        super.onResume();
        // Returning from system settings (where a channel may have been
        // deleted) or a warm relaunch re-creates anything missing, without
        // waiting for the web layer to ask.
        try { NotificationChannels.createAll(this); } catch (Exception ignored) {}
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // singleTask: a widget tap while the app is already running arrives
        // here instead of a fresh onCreate.
        setIntent(intent);
        handleRoute(intent);
    }

    /**
     * Sends the WebView to the route a widget tap (EXTRA_ROUTE) or a verified
     * App Link (VIEW/BROWSABLE for the site host) asked for. Only a plain
     * in-app path is honoured, so a spoofed intent cannot point the WebView
     * at another origin.
     */
    private void handleRoute(Intent intent) {
        String route = routeFrom(intent);
        if (route == null) return;
        try {
            WebView webView = getBridge() == null ? null : getBridge().getWebView();
            if (webView == null) return;
            // Post so a cold start's initial load (issued in super.onCreate)
            // cannot land after this and overwrite the requested route.
            webView.post(() -> {
                String origin = "https://localhost";
                try {
                    Uri current = Uri.parse(webView.getUrl());
                    if (("https".equals(current.getScheme()) || "http".equals(current.getScheme()))
                            && current.getHost() != null) {
                        origin = current.getScheme() + "://" + current.getHost()
                            + (current.getPort() > 0 ? ":" + current.getPort() : "");
                    }
                } catch (Exception ignored) {}
                webView.loadUrl(origin + route);
            });
        } catch (Exception ignored) {}
    }

    private static String routeFrom(Intent intent) {
        if (intent == null) return null;
        String extra = intent.getStringExtra(EXTRA_ROUTE);
        if (isSafeRoute(extra)) return extra;
        Uri data = intent.getData();
        if (data != null
                && ("https".equals(data.getScheme()) || "http".equals(data.getScheme()))
                && SITE_HOST.equals(data.getHost())) {
            StringBuilder route = new StringBuilder(data.getPath() == null ? "/" : data.getPath());
            if (data.getQuery() != null) route.append('?').append(data.getQuery());
            if (data.getFragment() != null) route.append('#').append(data.getFragment());
            if (isSafeRoute(route.toString())) return route.toString();
        }
        return null;
    }

    private static boolean isSafeRoute(String route) {
        if (route == null || !route.startsWith("/") || route.startsWith("//")) return false;
        for (int i = 0; i < route.length(); i += 1) {
            char c = route.charAt(i);
            if (c <= ' ' || c == 0x7f || c == '\\') return false;
        }
        return true;
    }
}
