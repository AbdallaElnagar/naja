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

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Creates reminder channels natively, one per (category, chosen sound).
 *
 * Android freezes a channel's sound at creation and never lets it change, so
 * choosing a different adhan voice or tone means a different channel id
 * ("adhan-makkah-v2"), and scheduling moves to it. The v2 suffix matters:
 * Android resurrects a deleted channel with its old (possibly silenced)
 * settings when the same id is recreated, so the v1 ids — some of which were
 * never created because newer sound ids were missing from the catalog below,
 * and some of which may sit at low importance — cannot be repaired in place.
 * Fresh ids are born with the right sound and importance. The web layer sends the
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
        {"azkar", "أذكار الصباح والمساء", "نغمة قصيرة", "4", "bell"},
        {"wird", "الورد اليومي", "نغمة قصيرة", "4", "bell"},
        {"sleep", "قبل النوم", "نغمة قصيرة هادئة", "4", "bell"},
        {"general", "تذكيرات تانية", "نغمة قصيرة", "4", "bell"},
    };

    /**
     * Pre-prayer channels, one per prayer, carrying the approved real human
     * voice («اقترب وقت صلاة الفجر» …). v2 ids: v1 carried the interim bell
     * and Android freezes a channel's sound at creation.
     */
    private static final String[][] PRE_PRAYER = {
        {"adhan-lead-fajr-v2", "تنبيه قبل صلاة الفجر", "pre_prayer_fajr"},
        {"adhan-lead-dhuhr-v2", "تنبيه قبل صلاة الظهر", "pre_prayer_dhuhr"},
        {"adhan-lead-asr-v2", "تنبيه قبل صلاة العصر", "pre_prayer_asr"},
        {"adhan-lead-maghrib-v2", "تنبيه قبل صلاة المغرب", "pre_prayer_maghrib"},
        {"adhan-lead-isha-v2", "تنبيه قبل صلاة العشاء", "pre_prayer_isha"},
    };

    /** sound id -> res/raw name; "" means no bundled file (silent/system). */
    private static final Map<String, String> SOUNDS = new HashMap<>();
    static {
        SOUNDS.put("adam", "adhan");
        SOUNDS.put("makkah", "adhan_makkah");
        SOUNDS.put("madinah", "adhan_madinah");
        SOUNDS.put("aaqib", "adhan_aaqib");
        SOUNDS.put("tobar", "adhan_tobar");
        SOUNDS.put("jazi", "adhan_jazi");
        SOUNDS.put("tone-subhanallah", "tone_subhanallah");
        SOUNDS.put("tone-takbir", "tone_takbir");
        SOUNDS.put("bell", "azkar");
        SOUNDS.put("system", "");
        SOUNDS.put("device", "");
        SOUNDS.put("silent", "");
    }

    public static String channelId(String category, String sound) {
        return category + "-" + canonical(sound) + "-v2";
    }

    /** Channel for a user-picked device sound; version bumps on every pick. */
    public static String deviceChannelId(Context context, String category) {
        int version = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getInt("device_version_" + category, 1);
        return category + "-device-v" + version;
    }

    public static String deviceUri(Context context, String category) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString("device_uri_" + category, null);
    }

    /** Saves a picked device sound, bumps its channel version, creates it. */
    public static String saveDeviceSound(Context context, String category, String uri, String title) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int version = prefs.getInt("device_version_" + category, 0) + 1;
        prefs.edit()
                .putString(category, "device")
                .putString("device_uri_" + category, uri)
                .putString("device_title_" + category, title)
                .putInt("device_version_" + category, version)
                .apply();
        createAll(context);
        return deviceChannelId(context, category);
    }

    /** Legacy spoken-tone ids map to the current catalog, as in the web layer. */
    public static String canonical(String sound) {
        if (sound == null) return "";
        switch (sound) {
            case "subhanallah":
            case "melody-subhanallah": return "tone-subhanallah";
            case "alhamdulillah":
            case "gong": case "koshi": case "tuning":
            case "melody-dawn": case "melody-breeze": case "melody-hijaz":
            case "melody-oud": case "melody-piano": case "melody-evening": return "bell";
            case "allahuakbar": return "tone-takbir";
            case "astaghfirullah": return "bell";
            case "salawat": return "bell";
            default: return sound;
        }
    }

    /** The remembered choice for a category, or its default. */
    public static String choice(Context context, String category) {
        String fallback = "bell";
        for (String[] spec : CATEGORIES) {
            if (spec[0].equals(category)) fallback = spec[4];
        }
        String saved = canonical(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString(category, fallback));
        return SOUNDS.containsKey(saved) ? saved : fallback;
    }

    /**
     * Remembers validated choices from the web layer, then creates their
     * channels. Returns the channel ids verified present afterwards, so the
     * caller can tell "created" apart from "silently rejected".
     */
    public static List<String> saveChoicesAndCreate(Context context, Map<String, String> choices) {
        SharedPreferences.Editor editor =
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        for (String[] spec : CATEGORIES) {
            String wanted = canonical(choices.get(spec[0]));
            if (SOUNDS.containsKey(wanted)) {
                editor.putString(spec[0], wanted);
            }
        }
        editor.apply();
        return createAll(context);
    }

    /** The channel id each category currently schedules onto, pre-prayer included. */
    public static List<String> expectedIds(Context context) {
        List<String> ids = new ArrayList<>();
        for (String[] spec : CATEGORIES) {
            String sound = choice(context, spec[0]);
            ids.add("device".equals(sound) ? deviceChannelId(context, spec[0]) : channelId(spec[0], sound));
        }
        for (String[] spec : PRE_PRAYER) ids.add(spec[0]);
        return ids;
    }

    /** Creates one channel if missing; returns true when it exists afterwards. */
    private static boolean createOne(Context context, NotificationManager manager, String id,
                                     String name, String description, int importance,
                                     String raw, boolean silent, boolean systemDefault) {
        return createOne(context, manager, id, name, description, importance, raw, silent, systemDefault, null);
    }

    private static boolean createOne(Context context, NotificationManager manager, String id,
                                     String name, String description, int importance,
                                     String raw, boolean silent, boolean systemDefault, String customUri) {
        try {
            if (manager.getNotificationChannel(id) == null) {
                NotificationChannel channel = new NotificationChannel(id, name, importance);
                channel.setDescription(description);
                channel.enableVibration(true);
                channel.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
                AudioAttributes attributes = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build();
                if (customUri != null && !customUri.isEmpty()) {
                    channel.setSound(Uri.parse(customUri), attributes);
                } else if (silent) {
                    channel.setSound(null, attributes);
                } else if (systemDefault || raw == null || raw.isEmpty()) {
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
        } catch (Exception ignored) {
            // Keep going: the remaining channels still need creating.
        }
        try {
            return manager.getNotificationChannel(id) != null;
        } catch (Exception ignored) {
            return false;
        }
    }

    /**
     * Creates the channel each category's current choice schedules onto.
     * Every category is isolated: one failing (bad resource, OEM quirk) must
     * not stop the rest — that is how adhan/azkar/wird can be missing while
     * sleep/general exist. Returns ids verified present afterwards.
     */
    public static List<String> createAll(Context context) {
        List<String> present = new ArrayList<>();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return present;
        NotificationManager manager =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return present;
        for (String[] spec : CATEGORIES) {
            String sound = choice(context, spec[0]);
            boolean device = "device".equals(sound);
            String id = device ? deviceChannelId(context, spec[0]) : channelId(spec[0], sound);
            if (createOne(context, manager, id, spec[1], spec[2],
                    Integer.parseInt(spec[3]), SOUNDS.get(sound),
                    "silent".equals(sound), "system".equals(sound),
                    device ? deviceUri(context, spec[0]) : null)) {
                present.add(id);
            }
        }
        for (String[] spec : PRE_PRAYER) {
            if (createOne(context, manager, spec[0], spec[1],
                    "صوت بشري: اقترب وقت الصلاة", 4, spec[2], false, false)) {
                present.add(spec[0]);
            }
        }
        return present;
    }

    /** Posts one immediate notification on a channel, bypassing the JS bridge. */
    public static boolean postTest(Context context, String channelId, String title) {
        // Posting to a missing channel is dropped by Android while looking
        // like success here, so refuse unless the channel really exists.
        if (!createAll(context).contains(channelId)) return false;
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
