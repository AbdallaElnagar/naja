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
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.view.Surface;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.ActivityCallback;
import androidx.activity.result.ActivityResult;
import android.app.Activity;
import android.media.Ringtone;
import android.media.RingtoneManager;

/**
 * The few system states the prayer alerts depend on and the web layer cannot
 * read: whether exact alarms are allowed, whether the battery optimiser will
 * delay them, and whether notifications are enabled at all. Each one has a
 * button that opens the exact settings screen that fixes it.
 */
@CapacitorPlugin(name = "NajaSystem")
public class NajaSystemPlugin extends Plugin implements SensorEventListener {

    // Compass state. The qibla screen asks for headings; the WebView's own
    // deviceorientation is unreliable on Android (the absolute event may
    // never fire, the plain alpha is relative), so the heading comes from
    // the rotation-vector sensor here, corrected to true north.
    private SensorManager sensorManager;
    private Sensor rotationSensor;
    private Sensor accelerometer;
    private Sensor magnetometer;
    private boolean compassWanted;
    private float declination;
    private int compassAccuracy = SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM;
    private final float[] gravityValues = new float[3];
    private final float[] magneticValues = new float[3];
    private boolean haveGravity;
    private boolean haveMagnetic;
    private long lastCompassNotify;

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

        // Battery state is three-valued: a missing PowerManager is "unknown",
        // never silently "optimized" (or, in the UI, a green check). This is
        // only the Android exemption; OEM autostart killers are not readable
        // through any public API, so diagnostics must not claim more.
        PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        String batteryState = "unknown";
        if (power != null) {
            try {
                batteryState = power.isIgnoringBatteryOptimizations(context.getPackageName())
                        ? "exempt" : "optimized";
            } catch (Exception ignored) {}
        }
        result.put("batteryState", batteryState);
        result.put("batteryUnrestricted", "exempt".equals(batteryState));
        int standbyBucket = -1;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            try {
                android.app.usage.UsageStatsManager usage =
                        (android.app.usage.UsageStatsManager) context.getSystemService(Context.USAGE_STATS_SERVICE);
                if (usage != null) standbyBucket = usage.getAppStandbyBucket();
            } catch (Exception ignored) {}
        }
        result.put("standbyBucket", standbyBucket);
        result.put("manufacturer", Build.MANUFACTURER);
        result.put("model", Build.MODEL);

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
        result.put("enabled", channel != null && channel.getImportance() != NotificationManager.IMPORTANCE_NONE);
        result.put("name", channel == null ? null : String.valueOf(channel.getName()));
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
        java.util.List<String> present =
                NotificationChannels.saveChoicesAndCreate(getContext(), choices);
        JSObject result = new JSObject();
        com.getcapacitor.JSArray channels = new com.getcapacitor.JSArray();
        for (String id : present) channels.put(id);
        result.put("channels", channels);
        com.getcapacitor.JSArray expected = new com.getcapacitor.JSArray();
        for (String id : NotificationChannels.expectedIds(getContext())) expected.put(id);
        result.put("expected", expected);
        call.resolve(result);
    }

    /** Opens Android's notification-sound picker for one reminder category. */
    @PluginMethod
    public void pickDeviceSound(PluginCall call) {
        String category = call.getString("category", "general");
        call.getData().put("category", category);
        Intent intent = new Intent(RingtoneManager.ACTION_RINGTONE_PICKER);
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_NOTIFICATION);
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, "اختر صوت الإشعار");
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true);
        intent.putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false);
        String existing = NotificationChannels.deviceUri(getContext(), category);
        if (existing != null) {
            intent.putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI, Uri.parse(existing));
        }
        startActivityForResult(call, intent, "deviceSoundResult");
    }

    @ActivityCallback
    public void deviceSoundResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("cancelled");
            return;
        }
        Uri uri = result.getData().getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI);
        if (uri == null) {
            call.reject("cancelled");
            return;
        }
        String category = call.getData().optString("category", "general");
        String title = "صوت من الجهاز";
        try {
            Ringtone ringtone = RingtoneManager.getRingtone(getContext(), uri);
            if (ringtone != null && ringtone.getTitle(getContext()) != null) {
                title = ringtone.getTitle(getContext());
            }
        } catch (Exception ignored) {}
        String channelId = NotificationChannels.saveDeviceSound(
                getContext(), category, uri.toString(), title);
        JSObject out = new JSObject();
        out.put("channelId", channelId);
        out.put("title", title);
        out.put("uri", uri.toString());
        call.resolve(out);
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

    /**
     * Deletes a channel. Note Android resurrects a deleted id with its old
     * settings on recreate, so this only repairs a truly missing channel;
     * a user-lowered importance is theirs to raise in system settings.
     */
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
        JSObject result = new JSObject();
        try {
            getContext().startActivity(intent);
            result.put("opened", "request");
        } catch (Exception missing) {
            // Some builds drop that screen; the app list is the next best thing.
            try {
                Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
                result.put("opened", "list");
            } catch (Exception unavailable) {
                call.reject("battery settings unavailable", unavailable);
                return;
            }
        }
        call.resolve(result);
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

    /**
     * Starts compass headings for the qibla screen: "compass" events with a
     * true-north heading (magnetic azimuth + declination for the given
     * place) and the sensor accuracy, so the screen can ask for calibration
     * when the reading cannot be trusted. Resolves available=false on a
     * device with no usable sensor instead of leaving the screen waiting.
     */
    @PluginMethod
    public void startCompass(PluginCall call) {
        double lat = call.getDouble("lat", 30.0444);
        double lon = call.getDouble("lon", 31.2357);
        if (Double.isNaN(lat) || Double.isInfinite(lat) || Double.isNaN(lon) || Double.isInfinite(lon)
                || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            lat = 30.0444;
            lon = 31.2357;
        }
        declination = new GeomagneticField((float) lat, (float) lon, 0f,
                System.currentTimeMillis()).getDeclination();
        sensorManager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        JSObject result = new JSObject();
        if (sensorManager == null) {
            result.put("available", false);
            result.put("sensor", "none");
            call.resolve(result);
            return;
        }
        rotationSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        accelerometer = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        magnetometer = sensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
        String sensor = rotationSensor != null ? "rotation-vector"
                : (accelerometer != null && magnetometer != null) ? "accel-mag" : "none";
        result.put("available", !"none".equals(sensor));
        result.put("sensor", sensor);
        compassWanted = !"none".equals(sensor);
        if (compassWanted) registerCompassSensors();
        call.resolve(result);
    }

    @PluginMethod
    public void stopCompass(PluginCall call) {
        compassWanted = false;
        unregisterCompassSensors();
        call.resolve();
    }

    private void registerCompassSensors() {
        if (sensorManager == null) return;
        unregisterCompassSensors();
        if (rotationSensor != null) {
            sensorManager.registerListener(this, rotationSensor, SensorManager.SENSOR_DELAY_UI);
        } else {
            if (accelerometer != null) {
                sensorManager.registerListener(this, accelerometer, SensorManager.SENSOR_DELAY_UI);
            }
            if (magnetometer != null) {
                sensorManager.registerListener(this, magnetometer, SensorManager.SENSOR_DELAY_UI);
            }
        }
    }

    private void unregisterCompassSensors() {
        if (sensorManager != null) sensorManager.unregisterListener(this);
        haveGravity = false;
        haveMagnetic = false;
    }

    @Override
    protected void handleOnPause() {
        // No headings while backgrounded; the sensor would only drain battery.
        unregisterCompassSensors();
    }

    @Override
    protected void handleOnResume() {
        if (compassWanted) registerCompassSensors();
    }

    @Override
    protected void handleOnDestroy() {
        compassWanted = false;
        unregisterCompassSensors();
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        compassAccuracy = accuracy;
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        float[] rotation = new float[9];
        if (event.sensor.getType() == Sensor.TYPE_ROTATION_VECTOR) {
            SensorManager.getRotationMatrixFromVector(rotation, event.values);
        } else {
            if (event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) {
                System.arraycopy(event.values, 0, gravityValues, 0, 3);
                haveGravity = true;
            } else if (event.sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) {
                System.arraycopy(event.values, 0, magneticValues, 0, 3);
                haveMagnetic = true;
            }
            if (!haveGravity || !haveMagnetic
                    || !SensorManager.getRotationMatrix(rotation, null, gravityValues, magneticValues)) {
                return;
            }
        }
        // The azimuth must describe the top of the screen as held, so remap
        // for the current display rotation (landscape would otherwise be
        // off by a quarter turn).
        int displayRotation = Surface.ROTATION_0;
        try {
            displayRotation = getActivity().getWindowManager().getDefaultDisplay().getRotation();
        } catch (Exception ignored) {}
        int axisX = SensorManager.AXIS_X;
        int axisY = SensorManager.AXIS_Y;
        if (displayRotation == Surface.ROTATION_90) {
            axisX = SensorManager.AXIS_Y;
            axisY = SensorManager.AXIS_MINUS_X;
        } else if (displayRotation == Surface.ROTATION_180) {
            axisX = SensorManager.AXIS_MINUS_X;
            axisY = SensorManager.AXIS_MINUS_Y;
        } else if (displayRotation == Surface.ROTATION_270) {
            axisX = SensorManager.AXIS_MINUS_Y;
            axisY = SensorManager.AXIS_X;
        }
        float[] remapped = new float[9];
        if (!SensorManager.remapCoordinateSystem(rotation, axisX, axisY, remapped)) return;
        float[] orientation = new float[3];
        SensorManager.getOrientation(remapped, orientation);
        double heading = Math.toDegrees(orientation[0]) + declination;
        heading = ((heading % 360) + 360) % 360;
        long now = System.currentTimeMillis();
        if (now - lastCompassNotify < 50) return;
        lastCompassNotify = now;
        JSObject data = new JSObject();
        data.put("heading", heading);
        data.put("accuracy", compassAccuracy);
        notifyListeners("compass", data);
    }
    @PluginMethod
    public void radioPlay(PluginCall call) {
        String stationId = call.getString("stationId", "");
        String title = call.getString("title", "راديو القرآن");
        com.getcapacitor.JSArray arr = call.getArray("urls");
        java.util.List<String> urls = new java.util.ArrayList<>();
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                String u = arr.optString(i, null);
                if (u != null && u.startsWith("https://")) urls.add(u);
            }
        }
        if (urls.isEmpty()) { call.reject("no stream urls"); return; }
        RadioService.play(getContext(), stationId, title, urls.toArray(new String[0]));
        call.resolve();
    }

    @PluginMethod
    public void radioStop(PluginCall call) {
        RadioService.stop(getContext());
        call.resolve();
    }

    @PluginMethod
    public void radioStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("stationId", RadioService.currentStationId);
        result.put("title", RadioService.currentTitle);
        result.put("playing", RadioService.playing);
        result.put("loading", RadioService.loading);
        result.put("error", RadioService.error);
        call.resolve(result);
    }

    /**
     * Robust episode download: native HTTP (no WebView CORS), Range resume
     * from a .part file, retries, progress events, size verification.
     * Saves under filesDir/<path> — the same place Capacitor Filesystem
     * Directory.Data reads from.
     */
    @PluginMethod
    public void downloadAudio(PluginCall call) {
        String url = call.getString("url", "");
        String path = call.getString("path", "");
        long expected = call.getLong("expectedBytes", 0L);
        if (!url.startsWith("https://") || path.isEmpty() || path.contains("..")) {
            call.reject("bad download request");
            return;
        }
        new Thread(() -> {
            java.io.File dest = new java.io.File(getContext().getFilesDir(), path);
            java.io.File part = new java.io.File(dest.getParentFile(), dest.getName() + ".part");
            try {
                if (dest.getParentFile() != null) dest.getParentFile().mkdirs();
                Exception lastError = null;
                for (int attempt = 0; attempt < 4; attempt++) {
                    try {
                        long have = part.exists() ? part.length() : 0;
                        if (expected > 0 && have > expected) { part.delete(); have = 0; }
                        java.net.HttpURLConnection conn =
                                (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                        conn.setConnectTimeout(20000);
                        conn.setReadTimeout(30000);
                        conn.setRequestProperty("User-Agent", "naja-android");
                        if (have > 0) conn.setRequestProperty("Range", "bytes=" + have + "-");
                        int code = conn.getResponseCode();
                        if (code == 416 && expected > 0 && have == expected) {
                            // Already fully downloaded in a previous attempt.
                        } else if (code == 200 || code == 206) {
                            boolean append = code == 206 && have > 0;
                            if (!append) have = 0;
                            long total = expected > 0 ? expected
                                    : have + Math.max(0, conn.getContentLengthLong());
                            try (java.io.InputStream in = new java.io.BufferedInputStream(conn.getInputStream());
                                 java.io.OutputStream out = new java.io.BufferedOutputStream(
                                         new java.io.FileOutputStream(part, append))) {
                                byte[] buf = new byte[65536];
                                long received = have;
                                long lastNotify = 0;
                                int n;
                                while ((n = in.read(buf)) != -1) {
                                    out.write(buf, 0, n);
                                    received += n;
                                    long now = System.currentTimeMillis();
                                    if (now - lastNotify > 400) {
                                        lastNotify = now;
                                        JSObject data = new JSObject();
                                        data.put("path", path);
                                        data.put("received", received);
                                        data.put("total", total);
                                        notifyListeners("downloadProgress", data);
                                    }
                                }
                                out.flush();
                            }
                        } else {
                            throw new java.io.IOException("HTTP " + code);
                        }
                        conn.disconnect();
                        long size = part.length();
                        if (expected > 0 && size != expected) {
                            throw new java.io.IOException("size " + size + " != " + expected);
                        }
                        if (dest.exists()) dest.delete();
                        if (!part.renameTo(dest)) throw new java.io.IOException("rename failed");
                        JSObject result = new JSObject();
                        result.put("path", path);
                        result.put("bytes", size);
                        call.resolve(result);
                        return;
                    } catch (Exception error) {
                        lastError = error;
                        try { Thread.sleep(1500L * (attempt + 1)); } catch (InterruptedException ignored) {}
                    }
                }
                call.reject("download failed: " + (lastError != null ? lastError.getMessage() : "unknown"), lastError);
            } catch (Exception error) {
                call.reject("download failed: " + error.getMessage(), error);
            }
        }).start();
    }

}
