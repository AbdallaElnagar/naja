package app.naja;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Wakes the widget exactly at the next prayer so the highlight moves on time. */
public final class AlarmScheduler {
  private static final int REQUEST = 41;
  private static final int TICK = 42;

  private AlarmScheduler() {}

  public static void schedule(Context context) {
    AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (manager == null) return;

    long now = System.currentTimeMillis();
    long at = PrayerCalc.nextAt(Prefs.lat(context), Prefs.lon(context), Prefs.method(context), Prefs.madhab(context), now) + 1000L;

    Intent intent = new Intent(context, PrayerAlarmReceiver.class).setAction(PrayerWidgetProvider.ACTION_REFRESH);
    PendingIntent pending = PendingIntent.getBroadcast(
        context, REQUEST, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

    boolean exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager.canScheduleExactAlarms();
    if (exact) {
      manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
    } else {
      manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
    }
  }

  /**
   * Redraws the countdown once a minute. RTC (not RTC_WAKEUP) so it never wakes a
   * sleeping phone: the countdown is only worth updating while someone is looking.
   */
  public static void scheduleTick(Context context) {
    AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (manager == null) return;

    Intent intent = new Intent(context, PrayerAlarmReceiver.class).setAction(PrayerWidgetProvider.ACTION_TICK);
    PendingIntent pending = PendingIntent.getBroadcast(
        context, TICK, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

    long nextMinute = (System.currentTimeMillis() / 60000L) * 60000L + 60000L;
    manager.setRepeating(AlarmManager.RTC, nextMinute, 60000L, pending);
  }
}
