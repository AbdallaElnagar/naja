package app.naja;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The few system states the prayer alerts depend on and the web layer cannot
 * read: whether exact alarms are allowed, whether the battery optimiser will
 * delay them, and whether notifications are enabled at all. Each one has a
 * button that opens the exact settings screen that fixes it.
 */
@CapacitorPlugin(name = "NajaSystem")
public class NajaSystemPlugin extends Plugin {

    @PluginMethod
    public void status(PluginCall call) {
        Context context = getContext();
        JSObject result = new JSObject();

        boolean exact = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            exact = alarms != null && alarms.canScheduleExactAlarms();
        }
        result.put("exactAlarms", exact);
        result.put("needsExactRequest", Build.VERSION.SDK_INT >= Build.VERSION_CODES.S);

        PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        result.put("batteryUnrestricted", power != null && power.isIgnoringBatteryOptimizations(context.getPackageName()));

        result.put("notificationsEnabled", NotificationManagerCompat.from(context).areNotificationsEnabled());
        result.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(result);
    }

    /** The installed build, so the web layer can tell the user a newer one exists. */
    @PluginMethod
    public void appVersion(PluginCall call) {
        JSObject result = new JSObject();
        try {
            android.content.pm.PackageInfo info = getContext().getPackageManager()
                    .getPackageInfo(getContext().getPackageName(), 0);
            result.put("name", info.versionName);
            result.put("code", Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? info.getLongVersionCode() : info.versionCode);
        } catch (Exception error) {
            call.reject("cannot read the package version", error);
            return;
        }
        call.resolve(result);
    }

    /** Whether the channel really exists, and how loud the system thinks it is. */
    @PluginMethod
    public void channel(PluginCall call) {
        String id = call.getString("id", "");
        JSObject result = new JSObject();
        NotificationManager manager = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel channel = manager == null ? null : manager.getNotificationChannel(id);
        result.put("id", id);
        result.put("exists", channel != null);
        result.put("importance", channel == null ? -1 : channel.getImportance());
        result.put("sound", channel == null ? null : (channel.getSound() == null ? null : channel.getSound().toString()));
        result.put("highImportance", channel != null && channel.getImportance() >= NotificationManager.IMPORTANCE_HIGH);
        call.resolve(result);
    }

    /**
     * Creates the reminder channels natively for the user's chosen sounds;
     * never waits on another plugin. Choices are validated and remembered
     * natively, so the channels exist even before the web layer loads.
     */
    @PluginMethod
    public void createChannels(PluginCall call) {
        java.util.Map<String, String> choices = new java.util.HashMap<>();
        com.getcapacitor.JSObject wanted = call.getObject("choices");
        if (wanted != null) {
            java.util.Iterator<String> keys = wanted.keys();
            while (keys.hasNext()) {
                String key = keys.next();
                String value = wanted.optString(key, null);
                if (value != null) choices.put(key, value);
            }
        }
        NotificationChannels.saveChoicesAndCreate(getContext(), choices);
        call.resolve();
    }

    /** Posts a test notification immediately on the named channel. */
    @PluginMethod
    public void testNotification(PluginCall call) {
        String id = call.getString("id", NotificationChannels.channelId("adhan", NotificationChannels.choice(getContext(), "adhan")));
        String title = call.getString("title", "نَجا");
        boolean posted = NotificationChannels.postTest(getContext(), id, title);
        JSObject result = new JSObject();
        result.put("posted", posted);
        call.resolve(result);
    }

    /** Deletes a channel so the next createChannel call can set its sound and importance again. */
    @PluginMethod
    public void resetChannel(PluginCall call) {
        String id = call.getString("id", "");
        NotificationManager manager = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) manager.deleteNotificationChannel(id);
        call.resolve();
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        Intent intent;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
        } else {
            intent = new Intent(Settings.ACTION_SETTINGS);
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
        intent.setData(Uri.parse("package:" + getContext().getPackageName()));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(intent);
        } catch (Exception missing) {
            // Some builds drop that screen; the app list is the next best thing.
            Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(fallback);
        }
        call.resolve();
    }

    /**
     * Redraws every widget on the home screen. A launcher keeps the old binding
     * after an app update and shows an empty box until something redraws it;
     * opening the app is the moment to repair that.
     */
    @PluginMethod
    public void refreshWidgets(PluginCall call) {
        PrayerWidgetProvider.refreshAll(getContext());
        JSObject result = new JSObject();
        result.put("refreshed", true);
        call.resolve(result);
    }

    /**
     * Mirrors the web layer's place / method / madhab into {@link Prefs}, the
     * only settings the widgets and the next-prayer alarm can read. Without
     * this they forever compute for the Cairo defaults. Saving also redraws
     * every widget and re-arms the alarms for the new place.
     */
    @PluginMethod
    public void saveWidgetPrefs(PluginCall call) {
        Context context = getContext();
        double lat = call.getDouble("lat", Prefs.lat(context));
        double lon = call.getDouble("lon", Prefs.lon(context));
        if (Double.isNaN(lat) || Double.isInfinite(lat) || Double.isNaN(lon) || Double.isInfinite(lon)
                || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            call.reject("invalid coordinates");
            return;
        }
        String city = call.getString("city", Prefs.city(context));
        String method = call.getString("method", Prefs.method(context));
        String madhab = call.getString("madhab", Prefs.madhab(context));
        Prefs.save(context, lat, lon,
            city == null || city.isEmpty() ? Prefs.city(context) : city,
            method == null || method.isEmpty() ? Prefs.method(context) : method,
            madhab == null || madhab.isEmpty() ? Prefs.madhab(context) : madhab);
        PrayerWidgetProvider.refreshAll(context);
        JSObject result = new JSObject();
        result.put("saved", true);
        call.resolve(result);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }
}
