package app.naja;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import java.util.HashMap;
import java.util.Map;

/**
 * Creates reminder channels natively, one per (category, chosen sound).
 *
 * Android freezes a channel's sound at creation and never lets it change, so
 * choosing a different adhan voice or tone means a different channel id
 * ("adhan-makkah-v1"), and scheduling moves to it. The web layer sends the
 * user's choices; they are validated against the catalog below, remembered
 * in SharedPreferences, and exactly those channels are created. Creating
 * them here does not depend on the web bundle, the bridge answering, or
 * notification permission.
 */
public final class NotificationChannels {
    private NotificationChannels() {}

    private static final String PREFS = "naja-sounds";

    /** category -> {name, description, importance, default sound} */
    private static final String[][] CATEGORIES = {
        {"adhan", "أذان الصلاة", "وقت كل صلاة", "5", "adam"},
        {"adhan-lead", "تنبيه قبل الصلاة", "قبل الصلاة بدقايق", "4", "bell"},
        {"azkar", "أذكار الصباح والمساء", "نغمة قصيرة", "4", "bell"},
        {"wird", "الورد اليومي", "نغمة قصيرة", "4", "gong"},
        {"sleep", "قبل النوم", "نغمة قصيرة هادئة", "4", "koshi"},
        {"general", "تذكيرات تانية", "نغمة قصيرة", "4", "tuning"},
    };

    /** sound id -> res/raw name; "" means no bundled file (silent/system). */
    private static final Map<String, String> SOUNDS = new HashMap<>();
    static {
        SOUNDS.put("adam", "adhan");
        SOUNDS.put("makkah", "adhan_makkah");
        SOUNDS.put("madinah", "adhan_madinah");
        SOUNDS.put("aaqib", "adhan_aaqib");
        SOUNDS.put("bell", "azkar");
        SOUNDS.put("gong", "wird");
        SOUNDS.put("koshi", "sleep");
        SOUNDS.put("tuning", "general");
        SOUNDS.put("melody-dawn", "melody_dawn");
        SOUNDS.put("melody-breeze", "melody_breeze");
        SOUNDS.put("melody-hijaz", "melody_hijaz");
        SOUNDS.put("melody-oud", "melody_oud");
        SOUNDS.put("melody-piano", "melody_piano");
        SOUNDS.put("melody-evening", "melody_evening");
        SOUNDS.put("system", "");
        SOUNDS.put("silent", "");
    }

    public static String channelId(String category, String sound) {
        return category + "-" + sound + "-v1";
    }

    /** The remembered choice for a category, or its default. */
    public static String choice(Context context, String category) {
        String fallback = "bell";
        for (String[] spec : CATEGORIES) {
            if (spec[0].equals(category)) fallback = spec[4];
        }
        String saved = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString(category, fallback);
        switch (saved) {
            case "subhanallah": return "melody-dawn";
            case "alhamdulillah": return "melody-breeze";
            case "allahuakbar": return "melody-hijaz";
            case "astaghfirullah": return "melody-oud";
            case "salawat": return "melody-evening";
            default: return SOUNDS.containsKey(saved) ? saved : fallback;
        }
    }

    /** Remembers validated choices from the web layer, then creates their channels. */
    public static void saveChoicesAndCreate(Context context, Map<String, String> choices) {
        SharedPreferences.Editor editor =
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        for (String[] spec : CATEGORIES) {
            String wanted = choices.get(spec[0]);
            if (wanted != null && SOUNDS.containsKey(wanted)) {
                editor.putString(spec[0], wanted);
            }
        }
        editor.apply();
        createAll(context);
    }

    /** Creates the channel each category's current choice schedules onto. */
    public static void createAll(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        for (String[] spec : CATEGORIES) {
            String sound = choice(context, spec[0]);
            String id = channelId(spec[0], sound);
            int importance = Integer.parseInt(spec[3]);
            NotificationChannel existing = manager.getNotificationChannel(id);
            // A channel keeps the importance it was born with; rebuild a quiet
            // one so the settings below actually apply.
            if (existing != null && existing.getImportance() < NotificationManager.IMPORTANCE_HIGH) {
                manager.deleteNotificationChannel(id);
                existing = null;
            }
            if (existing != null) continue;
            NotificationChannel channel = new NotificationChannel(id, spec[1], importance);
            channel.setDescription(spec[2]);
            channel.enableVibration(true);
            channel.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
            AudioAttributes attributes = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
            String raw = SOUNDS.get(sound);
            if ("silent".equals(sound)) {
                channel.setSound(null, attributes);
            } else if ("system".equals(sound) || raw == null || raw.isEmpty()) {
                channel.setSound(
                        RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                        attributes);
            } else {
                int soundId = context.getResources()
                        .getIdentifier(raw, "raw", context.getPackageName());
                if (soundId != 0) {
                    Uri uri = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://"
                            + context.getPackageName() + "/" + soundId);
                    channel.setSound(uri, attributes);
                }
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
