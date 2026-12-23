package app.naja;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.Map;

/** Draws the widget: five prayers, the next one highlighted, and a live countdown. */
public final class WidgetRenderer {
  private static final int[] ROW = {R.id.row_fajr, R.id.row_sunrise, R.id.row_dhuhr, R.id.row_asr, R.id.row_maghrib, R.id.row_isha};
  private static final int[] NAME = {R.id.name_fajr, R.id.name_sunrise, R.id.name_dhuhr, R.id.name_asr, R.id.name_maghrib, R.id.name_isha};
  private static final int[] TIME = {R.id.time_fajr, R.id.time_sunrise, R.id.time_dhuhr, R.id.time_asr, R.id.time_maghrib, R.id.time_isha};

  private WidgetRenderer() {}

  public static void update(Context context, AppWidgetManager manager, int widgetId) {
    RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.prayer_widget);

    double lat = Prefs.lat(context);
    double lon = Prefs.lon(context);
    String method = Prefs.method(context);
    String madhab = Prefs.madhab(context);
    long now = System.currentTimeMillis();

    views.setTextViewText(R.id.widget_title, context.getString(R.string.widget_title));
    views.setTextViewText(R.id.widget_city, Prefs.city(context));

    Map<String, Long> times = PrayerCalc.times(lat, lon, method, madhab, new Date(now));
    SimpleDateFormat clock = new SimpleDateFormat("HH:mm", Locale.US);
    String next = PrayerCalc.next(lat, lon, method, madhab, now);
    long nextAt = PrayerCalc.nextAt(lat, lon, method, madhab, now);

    for (int index = 0; index < PrayerCalc.NAMES.length; index += 1) {
      String key = PrayerCalc.NAMES[index];
      Long at = times.get(key);
      views.setTextViewText(TIME[index], at == null ? "--:--" : clock.format(new Date(at)));
      boolean isNext = key.equals(next);
      views.setTextViewText(NAME[index], label(context, key));
      views.setTextColor(NAME[index], context.getColor(isNext ? R.color.naja_mint : (key.equals("sunrise") ? R.color.naja_dim : R.color.naja_ink)));
      views.setTextColor(TIME[index], context.getColor(isNext ? R.color.naja_mint : (key.equals("sunrise") ? R.color.naja_dim : R.color.naja_ink)));
      views.setViewVisibility(ROW[index], android.view.View.VISIBLE);
      if (isNext) {
        views.setInt(ROW[index], "setBackgroundResource", R.drawable.row_bg);
      } else {
        views.setInt(ROW[index], "setBackgroundColor", 0x00000000);
      }
    }

    views.setTextViewText(R.id.next_label, context.getString(R.string.next_prayer) + " · " + label(context, next));

    // The launcher ticks a Chronometer itself: no wake-ups, no battery cost.
    long remaining = Math.max(0, nextAt - now);
    views.setChronometer(R.id.countdown, SystemClock.elapsedRealtime() + remaining, "%s", true);
    views.setChronometerCountDown(R.id.countdown, true);

    Intent open = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://naja-ten.vercel.app/"));
    PendingIntent pending = PendingIntent.getActivity(
        context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    views.setOnClickPendingIntent(R.id.widget_title, pending);
    views.setOnClickPendingIntent(R.id.countdown, pending);

    manager.updateAppWidget(widgetId, views);
  }

  private static String label(Context context, String key) {
    switch (key) {
      case "fajr": return context.getString(R.string.fajr);
      case "sunrise": return context.getString(R.string.sunrise);
      case "dhuhr": return context.getString(R.string.dhuhr);
      case "asr": return context.getString(R.string.asr);
      case "maghrib": return context.getString(R.string.maghrib);
      default: return context.getString(R.string.isha);
    }
  }
}
