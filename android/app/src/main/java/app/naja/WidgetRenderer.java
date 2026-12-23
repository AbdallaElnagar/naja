package app.naja;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.Map;

/**
 * Draws the widget. Two layouts: a compact one for 2x2 and a full one that adds
 * the six times. The countdown is drawn by us, not by Chronometer, because
 * Chronometer formats its digits in the device locale and this app is always
 * Latin digits.
 */
public final class WidgetRenderer {
  private static final int[] ROW = {R.id.row_fajr, R.id.row_sunrise, R.id.row_dhuhr, R.id.row_asr, R.id.row_maghrib, R.id.row_isha};
  private static final int[] NAME = {R.id.name_fajr, R.id.name_sunrise, R.id.name_dhuhr, R.id.name_asr, R.id.name_maghrib, R.id.name_isha};
  private static final int[] TIME = {R.id.time_fajr, R.id.time_sunrise, R.id.time_dhuhr, R.id.time_asr, R.id.time_maghrib, R.id.time_isha};

  /** Below this width in dp the six times do not fit, so the compact layout is used. */
  private static final int FULL_MIN_WIDTH_DP = 220;
  /** Below this height the six rows do not fit; the medium layout shows one strip of times instead. */
  private static final int FULL_MIN_HEIGHT_DP = 240;

  private WidgetRenderer() {}

  public static void update(Context context, AppWidgetManager manager, int widgetId) {
    try {
      draw(context, manager, widgetId);
    } catch (Throwable error) {
      // Never leave a blank widget: fall back to the compact layout with what we know.
      RemoteViews fallback = new RemoteViews(context.getPackageName(), R.layout.prayer_widget_small);
      fallback.setTextViewText(R.id.widget_city, Prefs.city(context));
      fallback.setTextViewText(R.id.next_name, context.getString(R.string.widget_title));
      fallback.setTextViewText(R.id.countdown, "--:--");
      fallback.setTextViewText(R.id.next_label, context.getString(R.string.set_city));
      manager.updateAppWidget(widgetId, fallback);
    }
  }

  private static void draw(Context context, AppWidgetManager manager, int widgetId) {
    int layout = layoutFor(manager, widgetId);
    boolean full = layout == R.layout.prayer_widget;
    boolean medium = layout == R.layout.prayer_widget_medium;
    RemoteViews views = new RemoteViews(context.getPackageName(), layout);

    double lat = Prefs.lat(context);
    double lon = Prefs.lon(context);
    String method = Prefs.method(context);
    String madhab = Prefs.madhab(context);
    long now = System.currentTimeMillis();

    SimpleDateFormat clock = new SimpleDateFormat("HH:mm", Locale.US);
    String next = PrayerCalc.next(lat, lon, method, madhab, now);
    long nextAt = PrayerCalc.nextAt(lat, lon, method, madhab, now);

    views.setTextViewText(R.id.widget_city, Prefs.city(context));
    views.setTextViewText(R.id.next_name, label(context, next));
    views.setTextViewText(R.id.countdown, countdown(nextAt - now));
    views.setTextViewText(R.id.next_label, context.getString(R.string.next_label, clock.format(new Date(nextAt))));

    if (full || medium) {
      Map<String, Long> times = PrayerCalc.times(lat, lon, method, madhab, new Date(now));
      if (medium) {
        StringBuilder strip = new StringBuilder();
        for (String key : PrayerCalc.NAMES) {
          Long at = times.get(key);
          if (at == null) continue;
          if (strip.length() > 0) strip.append("  ·  ");
          strip.append(clock.format(new Date(at)));
        }
        views.setTextViewText(R.id.times_strip, strip.toString());
      }
      for (int index = 0; index < PrayerCalc.NAMES.length; index += 1) {
        String key = PrayerCalc.NAMES[index];
        Long at = times.get(key);
        views.setTextViewText(TIME[index], at == null ? "--:--" : clock.format(new Date(at)));
        boolean isNext = key.equals(next);
        views.setTextViewText(NAME[index], label(context, key));
        int color = isNext ? R.color.naja_mint : (key.equals("sunrise") ? R.color.naja_dim : R.color.naja_ink);
        views.setTextColor(NAME[index], context.getColor(color));
        views.setTextColor(TIME[index], context.getColor(color));
        if (isNext) {
          views.setInt(ROW[index], "setBackgroundResource", R.drawable.row_bg);
        } else {
          views.setInt(ROW[index], "setBackgroundColor", 0x00000000);
        }
      }
    }

    Intent open = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://naja-ten.vercel.app/prayer-times"));
    PendingIntent pending = PendingIntent.getActivity(
        context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    views.setOnClickPendingIntent(R.id.next_name, pending);
    views.setOnClickPendingIntent(R.id.countdown, pending);
    views.setOnClickPendingIntent(R.id.widget_city, pending);

    manager.updateAppWidget(widgetId, views);
  }

  static int layoutFor(AppWidgetManager manager, int widgetId) {
    Bundle options = manager.getAppWidgetOptions(widgetId);
    int width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
    int height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 180);
    if (width < FULL_MIN_WIDTH_DP) return R.layout.prayer_widget_small;
    if (height < FULL_MIN_HEIGHT_DP) return R.layout.prayer_widget_medium;
    return R.layout.prayer_widget;
  }

  /** "1:23" (hours:minutes), "0:07" in the last hour, "الآن" in the last minute. Latin digits always. */
  static String countdown(long remainingMs) {
    long seconds = Math.max(0, remainingMs) / 1000L;
    if (seconds < 60) return "الآن";
    long minutes = seconds / 60L;
    return String.format(Locale.US, "%d:%02d", minutes / 60L, minutes % 60L);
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
