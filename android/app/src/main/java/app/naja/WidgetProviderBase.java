package app.naja;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

/**
 * Shared lifecycle for every نَجا home-screen widget. Each concrete provider is
 * one entry in the launcher's widget picker; they differ only in which layout
 * family {@link WidgetRenderer} draws for them.
 *
 * Refresh triggers, all already in place before the extra widgets existed:
 * the minute tick and the exact alarm at the next prayer (AlarmScheduler,
 * non-waking RTC for the tick), boot / app update (BootReceiver), clock and
 * date changes (manifest), and the web layer asking after settings change
 * (NajaSystemPlugin.refreshWidgets). Every trigger redraws every widget kind,
 * so the countdown, the highlight, the Hijri date and the daily dhikr all
 * roll over together.
 */
public abstract class WidgetProviderBase extends AppWidgetProvider {
  public static final String ACTION_REFRESH = "app.naja.REFRESH";
  public static final String ACTION_TICK = "app.naja.TICK";

  /** Which layout family this provider draws. */
  protected abstract WidgetRenderer.Kind kind();

  /** Every provider in the picker, so one trigger can redraw them all. */
  private static final Class<?>[] PROVIDERS = {
    PrayerWidgetProvider.class,
    NextPrayerWidgetProvider.class,
    PrayerTimesWidgetProvider.class,
    DailyDhikrWidgetProvider.class,
    HijriQiblaWidgetProvider.class,
    HadithWidgetProvider.class,
    AyahWidgetProvider.class,
    QuoteWidgetProvider.class,
  };

  private static final WidgetRenderer.Kind[] KINDS = {
    WidgetRenderer.Kind.AUTO,
    WidgetRenderer.Kind.NEXT,
    WidgetRenderer.Kind.TIMES,
    WidgetRenderer.Kind.DHIKR,
    WidgetRenderer.Kind.HIJRI_QIBLA,
    WidgetRenderer.Kind.HADITH,
    WidgetRenderer.Kind.AYAH,
    WidgetRenderer.Kind.QUOTE,
  };

  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    for (int id : ids) WidgetRenderer.update(context, manager, id, kind());
    AlarmScheduler.schedule(context);
    AlarmScheduler.scheduleTick(context);
  }

  @Override
  public void onEnabled(Context context) {
    // First widget of this kind placed: make sure the tick and the
    // next-prayer alarm are armed even if the app was never opened since boot.
    AlarmScheduler.schedule(context);
    AlarmScheduler.scheduleTick(context);
  }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int widgetId, Bundle newOptions) {
    // The user resized it: the layout may need to switch between compact and full.
    WidgetRenderer.update(context, manager, widgetId, kind());
  }

  @Override
  public void onReceive(Context context, Intent intent) {
    super.onReceive(context, intent);
    // Only the original provider answers the broadcast triggers; it redraws
    // every kind, so the others answering too would just draw five times.
    // Its manifest receiver exists whether or not that widget is placed.
    if (kind() != WidgetRenderer.Kind.AUTO) return;
    String action = intent.getAction();
    if (action == null) return;
    if (action.equals(ACTION_REFRESH)
        || action.equals(Intent.ACTION_TIME_CHANGED)
        || action.equals(Intent.ACTION_TIMEZONE_CHANGED)
        || action.equals(Intent.ACTION_DATE_CHANGED)) {
      refreshAll(context);
      return;
    }
    if (action.equals(ACTION_TICK)) {
      redrawAll(context);
    }
  }

  public static void refreshAll(Context context) {
    redrawAll(context);
    AlarmScheduler.schedule(context);
    AlarmScheduler.scheduleTick(context);
  }

  public static void redrawAll(Context context) {
    AppWidgetManager manager = AppWidgetManager.getInstance(context);
    for (int i = 0; i < PROVIDERS.length; i += 1) {
      int[] ids = manager.getAppWidgetIds(new ComponentName(context, PROVIDERS[i]));
      for (int id : ids) WidgetRenderer.update(context, manager, id, KINDS[i]);
    }
  }
}
