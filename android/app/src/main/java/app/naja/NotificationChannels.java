package app.naja;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.Context;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

/**
 * Creates every reminder channel natively, at app start.
 *
 * The web layer used to be the only place channels were created, through the
 * LocalNotifications plugin. When that bridge call never answered, no channel
 * existed and Android silently dropped every alert. Creating them here does
 * not depend on the web bundle, the bridge, or notification permission.
 */
public final class NotificationChannels {
    private NotificationChannels() {}

    private static final String[][] CHANNELS = {
        // id, name, description, sound resource, importance
        {"adhan-3", "أذان الصلاة", "وقت كل صلاة، وقبلها 15 دقيقة", "adhan", "5"},
        {"azkar-2", "أذكار الصباح والمساء", "نغمة قصيرة", "azkar", "4"},
        {"wird-2", "الورد اليومي", "نغمة قصيرة", "wird", "4"},
        {"sleep-2", "قبل النوم", "نغمة قصيرة هادئة", "sleep", "4"},
        {"general-2", "تذكيرات تانية", "نغمة قصيرة", "general", "4"},
    };

    public static void createAll(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        for (String[] spec : CHANNELS) {
            int importance = Integer.parseInt(spec[4]);
            NotificationChannel existing = manager.getNotificationChannel(spec[0]);
            // A channel keeps the importance/sound it was born with; rebuild a
            // quiet one so the settings below actually apply.
            if (existing != null && existing.getImportance() < NotificationManager.IMPORTANCE_HIGH) {
                manager.deleteNotificationChannel(spec[0]);
                existing = null;
            }
            if (existing != null) continue;
            NotificationChannel channel = new NotificationChannel(spec[0], spec[1], importance);
            channel.setDescription(spec[2]);
            channel.enableVibration(true);
            channel.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
            int soundId = context.getResources().getIdentifier(spec[3], "raw", context.getPackageName());
            if (soundId != 0) {
                Uri sound = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://"
                        + context.getPackageName() + "/" + soundId);
                channel.setSound(sound, new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build());
            }
            manager.createNotificationChannel(channel);
        }
    }

    /** Posts one immediate notification on a channel, bypassing the JS bridge. */
    public static boolean postTest(Context context, String channelId, String title) {
        createAll(context);
        if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) return false;
        android.app.Notification notification = new NotificationCompat.Builder(context, channelId)
                .setSmallIcon(R.drawable.ic_stat_naja)
                .setContentTitle(title)
                .setContentText("دي تجربة للصوت.")
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .build();
        try {
            NotificationManagerCompat.from(context).notify(9000, notification);
            return true;
        } catch (SecurityException denied) {
            return false;
        }
    }
}
