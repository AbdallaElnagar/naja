package app.naja;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;

/** Foreground service so Quran radio keeps playing after leaving the page/app. */
public class RadioService extends Service {
    public static final String ACTION_PLAY = "app.naja.RADIO_PLAY";
    public static final String ACTION_STOP = "app.naja.RADIO_STOP";
    public static final String ACTION_TOGGLE = "app.naja.RADIO_TOGGLE";
    private static final String CHANNEL = "naja_radio";
    private static final int NOTIFICATION_ID = 4242;

    public static volatile String currentStationId;
    public static volatile String currentTitle;
    public static volatile boolean playing;
    public static volatile boolean loading;
    public static volatile String error;

    private MediaPlayer player;
    private String[] urls;
    private int urlIndex;
    private int attempt;

    public static void play(Context context, String stationId, String title, String[] urls) {
        Intent intent = new Intent(context, RadioService.class).setAction(ACTION_PLAY);
        intent.putExtra("stationId", stationId);
        intent.putExtra("title", title);
        intent.putExtra("urls", urls);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(intent);
        else context.startService(intent);
    }

    public static void stop(Context context) {
        context.startService(new Intent(context, RadioService.class).setAction(ACTION_STOP));
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        if (ACTION_STOP.equals(action)) { stopPlayback(); return START_NOT_STICKY; }
        if (ACTION_TOGGLE.equals(action)) {
            if (player != null && playing) { player.pause(); playing = false; }
            else if (player != null) { player.start(); playing = true; }
            updateNotification();
            return START_STICKY;
        }
        if (ACTION_PLAY.equals(action)) {
            currentStationId = intent.getStringExtra("stationId");
            currentTitle = intent.getStringExtra("title");
            urls = intent.getStringArrayExtra("urls");
            urlIndex = 0;
            error = null;
            startForegroundWithNotification();
            tryNext(++attempt);
        }
        return START_STICKY;
    }

    private void tryNext(int myAttempt) {
        releasePlayer();
        if (urls == null || urlIndex >= urls.length) {
            loading = false; playing = false; error = "stream unavailable";
            stopForeground(true); stopSelf(); return;
        }
        loading = true; playing = false; updateNotification();
        player = new MediaPlayer();
        player.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
        player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
        player.setOnPreparedListener(mp -> {
            if (myAttempt != attempt) return;
            loading = false; playing = true; mp.start(); updateNotification();
        });
        player.setOnErrorListener((mp, what, extra) -> {
            if (myAttempt == attempt) { urlIndex++; tryNext(myAttempt); }
            return true;
        });
        try {
            player.setDataSource(urls[urlIndex]);
            player.prepareAsync();
        } catch (Exception e) {
            urlIndex++; tryNext(myAttempt);
        }
    }

    private void stopPlayback() {
        attempt++;
        releasePlayer();
        playing = false; loading = false; currentStationId = null; currentTitle = null;
        stopForeground(true); stopSelf();
    }

    private void releasePlayer() {
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) {}
            player.release(); player = null;
        }
    }

    @Override public void onDestroy() { releasePlayer(); playing = false; loading = false; super.onDestroy(); }

    private void startForegroundWithNotification() {
        Notification notification = buildNotification();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else startForeground(NOTIFICATION_ID, notification);
    }

    private void updateNotification() {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null && currentStationId != null) manager.notify(NOTIFICATION_ID, buildNotification());
    }

    private Notification buildNotification() {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && manager.getNotificationChannel(CHANNEL) == null) {
            manager.createNotificationChannel(new NotificationChannel(
                    CHANNEL, "راديو القرآن", NotificationManager.IMPORTANCE_LOW));
        }
        Intent open = new Intent(this, MainActivity.class)
                .putExtra(MainActivity.EXTRA_ROUTE, "/radio")
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openIntent = PendingIntent.getActivity(this, 1, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent toggleIntent = PendingIntent.getService(this, 2,
                new Intent(this, RadioService.class).setAction(ACTION_TOGGLE),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stopIntent = PendingIntent.getService(this, 3,
                new Intent(this, RadioService.class).setAction(ACTION_STOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_naja)
                .setContentTitle(currentTitle == null ? "راديو القرآن" : currentTitle)
                .setContentText(loading ? "جاري الاتصال بالبث…" : playing ? "البث شغال — نَجا" : "البث متوقف مؤقتًا")
                .setContentIntent(openIntent)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .addAction(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                        playing ? "إيقاف مؤقت" : "تشغيل", toggleIntent)
                .addAction(android.R.drawable.ic_menu_close_clear_cancel, "إغلاق", stopIntent)
                .build();
    }
}
