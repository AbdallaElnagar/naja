package app.naja;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Wakes the widget exactly at the next prayer so the highlight moves on time. */
public final class AlarmScheduler {
  private static final int REQUEST = 41;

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
}
