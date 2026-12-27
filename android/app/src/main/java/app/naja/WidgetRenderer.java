package app.naja;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.Map;

/**
 * Draws every widget kind from the same on-device data: prayer times from
 * {@link PrayerCalc} over the settings mirrored in {@link Prefs}, plus
 * {@link WidgetContent} for the Hijri date, qibla bearing and daily dhikr.
 * The countdown is drawn by us, not by Chronometer, because Chronometer
 * formats its digits in the device locale and this app is always Latin digits.
 *
 * Taps open the app itself at the matching route: an explicit intent to
 * {@link MainActivity} carrying the route as an extra. A VIEW intent to the
 * site depended on App Links verification against the installed signing key,
 * and when that failed the tap landed in the browser instead of the app.
 */
public final class WidgetRenderer {
  public enum Kind { AUTO, NEXT, TIMES, DHIKR, HIJRI_QIBLA, HADITH, AYAH, QUOTE }

  private static final int[] ROW = {R.id.row_fajr, R.id.row_sunrise, R.id.row_dhuhr, R.id.row_asr, R.id.row_maghrib, R.id.row_isha};
  private static final int[] NAME = {R.id.name_fajr, R.id.name_sunrise, R.id.name_dhuhr, R.id.name_asr, R.id.name_maghrib, R.id.name_isha};
  private static final int[] TIME = {R.id.time_fajr, R.id.time_sunrise, R.id.time_dhuhr, R.id.time_asr, R.id.time_maghrib, R.id.time_isha};

  /** Below this width in dp the six times do not fit, so the compact layout is used. */
  private static final int FULL_MIN_WIDTH_DP = 220;
  /** Below this height the six rows do not fit; the medium layout shows one strip of times instead. */
  private static final int FULL_MIN_HEIGHT_DP = 240;

  private WidgetRenderer() {}

  public static void update(Context context, AppWidgetManager manager, int widgetId) {
    update(context, manager, widgetId, Kind.AUTO);
  }

  public static void update(Context context, AppWidgetManager manager, int widgetId, Kind kind) {
    try {
      draw(context, manager, widgetId, kind);
    } catch (Throwable error) {
      // Never leave a blank widget: fall back to the compact layout with what we know.
      RemoteViews fallback = new RemoteViews(context.getPackageName(), R.layout.prayer_widget_small);
      fallback.setTextViewText(R.id.widget_city, Prefs.city(context));
      fallback.setTextViewText(R.id.next_name, context.getString(R.string.widget_title));
      fallback.setTextViewText(R.id.countdown, "--:--");
      fallback.setTextViewText(R.id.next_label, context.getString(R.string.set_city));
      fallback.setTextViewText(R.id.widget_hijri, WidgetContent.hijriLabel(System.currentTimeMillis()));
      fallback.setOnClickPendingIntent(R.id.widget_root, open(context, "/prayer-times"));
      manager.updateAppWidget(widgetId, fallback);
    }
  }

  private static void draw(Context context, AppWidgetManager manager, int widgetId, Kind kind) {
    double lat = Prefs.lat(context);
    double lon = Prefs.lon(context);
    String method = Prefs.method(context);
    String madhab = Prefs.madhab(context);
    long now = System.currentTimeMillis();
    SimpleDateFormat clock = new SimpleDateFormat("h:mm a", Locale.US);
    java.text.DateFormatSymbols symbols = new java.text.DateFormatSymbols(Locale.US);
    symbols.setAmPmStrings(new String[] {"ص", "م"});
    clock.setDateFormatSymbols(symbols);
    String next = PrayerCalc.next(lat, lon, method, madhab, now);
    long nextAt = PrayerCalc.nextAt(lat, lon, method, madhab, now);

    switch (kind) {
      case NEXT: {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_next);
        fillNext(context, views, next, nextAt, now, clock);
        views.setOnClickPendingIntent(R.id.widget_root, open(context, "/prayer-times"));
        manager.updateAppWidget(widgetId, views);
        return;
      }
      case TIMES: {
        // A short, wide placement cannot hold six rows: reuse the strip layout.
        int layout = heightDp(manager, widgetId) < FULL_MIN_HEIGHT_DP
            ? R.layout.prayer_widget_medium : R.layout.widget_times;
        RemoteViews views = new RemoteViews(context.getPackageName(), layout);
        fillNext(context, views, next, nextAt, now, clock);
        fillTimes(context, views, lat, lon, method, madhab, now, next, clock,
            layout == R.layout.prayer_widget_medium);
        views.setOnClickPendingIntent(R.id.widget_root, open(context, "/prayer-times"));
        views.setOnClickPendingIntent(R.id.shortcut_qibla, open(context, "/qibla"));
        manager.updateAppWidget(widgetId, views);
        return;
      }
      case DHIKR: {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_dhikr);
        WidgetContent.DailyItem item = WidgetContent.daily(now);
        views.setTextViewText(R.id.dhikr_title, item.title);
        views.setTextViewText(R.id.dhikr_text, item.text);
        views.setTextViewText(R.id.dhikr_source, item.source);
        views.setTextViewText(R.id.widget_hijri, WidgetContent.hijriLabel(now));
        views.setOnClickPendingIntent(R.id.widget_root, open(context, "/azkar"));
        views.setOnClickPendingIntent(R.id.shortcut_tasbih, open(context, "/tasbih"));
        manager.updateAppWidget(widgetId, views);
        return;
      }
      case HADITH:
      case AYAH:
      case QUOTE: {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_dhikr);
        WidgetContent.DailyItem item = kind == Kind.HADITH ? WidgetContent.hadith(now)
            : kind == Kind.AYAH ? WidgetContent.ayah(now) : WidgetContent.quote(now);
        views.setTextViewText(R.id.dhikr_title, item.title);
        views.setTextViewText(R.id.dhikr_text, item.text);
        views.setTextViewText(R.id.dhikr_source, item.source);
        views.setTextViewText(R.id.widget_hijri, WidgetContent.hijriLabel(now));
        views.setOnClickPendingIntent(R.id.widget_root, open(context,
            kind == Kind.HADITH ? "/hadiths" : kind == Kind.AYAH ? "/quran" : "/quotes"));
        views.setOnClickPendingIntent(R.id.shortcut_tasbih, open(context, "/tasbih"));
        manager.updateAppWidget(widgetId, views);
        return;
      }
      case HIJRI_QIBLA: {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_hijri_qibla);
        views.setTextViewText(R.id.hijri_big, WidgetContent.hijriLabel(now));
        views.setTextViewText(R.id.gregorian_date, gregorian(now));
        views.setTextViewText(R.id.widget_city, Prefs.city(context));
        views.setTextViewText(R.id.qibla_bearing, WidgetContent.qiblaLabel(lat, lon));
        views.setTextViewText(R.id.next_label,
            context.getString(R.string.next_label, label(context, next) + " · " + clock.format(new Date(nextAt))));
        views.setOnClickPendingIntent(R.id.widget_root, open(context, "/qibla"));
        views.setOnClickPendingIntent(R.id.hijri_big, open(context, "/calendar"));
        views.setOnClickPendingIntent(R.id.gregorian_date, open(context, "/calendar"));
        manager.updateAppWidget(widgetId, views);
        return;
      }
      default: { // AUTO: the original resizable widget.
        int layout = layoutFor(manager, widgetId);
        RemoteViews views = new RemoteViews(context.getPackageName(), layout);
        fillNext(context, views, next, nextAt, now, clock);
        if (layout != R.layout.prayer_widget_small) {
          fillTimes(context, views, lat, lon, method, madhab, now, next, clock,
              layout == R.layout.prayer_widget_medium);
          views.setOnClickPendingIntent(R.id.shortcut_qibla, open(context, "/qibla"));
        }
        views.setOnClickPendingIntent(R.id.widget_root, open(context, "/prayer-times"));
        manager.updateAppWidget(widgetId, views);
      }
    }
  }

  /** City, Hijri date, next prayer name, countdown and its clock time. Present in every prayer layout. */
  private static void fillNext(Context context, RemoteViews views, String next, long nextAt,
                               long now, SimpleDateFormat clock) {
    views.setTextViewText(R.id.widget_city, Prefs.city(context));
    views.setTextViewText(R.id.widget_hijri, WidgetContent.hijriLabel(now));
    views.setTextViewText(R.id.next_name, label(context, next));
    views.setTextViewText(R.id.countdown, countdown(nextAt - now));
    views.setTextViewText(R.id.next_label,
        context.getString(R.string.next_label, clock.format(new Date(nextAt))));
  }

  /** The six times: one strip on the medium layout, highlighted rows on the full ones. */
  private static void fillTimes(Context context, RemoteViews views, double lat, double lon,
                                String method, String madhab, long now, String next,
                                SimpleDateFormat clock, boolean strip) {
    Map<String, Long> times = PrayerCalc.times(lat, lon, method, madhab, new Date(now));
    if (strip) {
      StringBuilder line = new StringBuilder();
      for (String key : PrayerCalc.NAMES) {
        Long at = times.get(key);
        if (at == null) continue;
        if (line.length() > 0) line.append("  ·  ");
        line.append(clock.format(new Date(at)));
      }
      views.setTextViewText(R.id.times_strip, line.toString());
      return;
    }
    for (int index = 0; index < PrayerCalc.NAMES.length; index += 1) {
      String key = PrayerCalc.NAMES[index];
      Long at = times.get(key);
      views.setTextViewText(TIME[index], at == null ? "--:--" : clock.format(new Date(at)));
      boolean isNext = key.equals(next);
      views.setTextViewText(NAME[index], label(context, key));
      int color = isNext ? R.color.naja_gold : (key.equals("sunrise") ? R.color.naja_dim : R.color.naja_ink);
      views.setTextColor(NAME[index], context.getColor(color));
      views.setTextColor(TIME[index], context.getColor(color));
      if (isNext) {
        views.setInt(ROW[index], "setBackgroundResource", R.drawable.row_bg);
      } else {
        views.setInt(ROW[index], "setBackgroundColor", 0x00000000);
      }
    }
  }

  private static PendingIntent open(Context context, String route) {
    Intent intent = new Intent(context, MainActivity.class);
    intent.putExtra(MainActivity.EXTRA_ROUTE, route);
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    // PendingIntent identity ignores extras, so the data URI (and the request
    // code) keep each route's PendingIntent distinct instead of merging.
    intent.setData(Uri.parse("naja://widget" + route));
    return PendingIntent.getActivity(context, route.hashCode(), intent,
        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  private static String gregorian(long now) {
    SimpleDateFormat format = new SimpleDateFormat(
        "EEEE، d MMMM yyyy", Locale.forLanguageTag("ar-EG-u-nu-latn"));
    return format.format(new Date(now));
  }

  private static int heightDp(AppWidgetManager manager, int widgetId) {
    Bundle options = manager.getAppWidgetOptions(widgetId);
    return options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 180);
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
