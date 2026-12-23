package app.naja;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

/** Receives the widget lifecycle and every refresh trigger. */
public class PrayerWidgetProvider extends AppWidgetProvider {
  public static final String ACTION_REFRESH = "app.naja.REFRESH";
  public static final String ACTION_TICK = "app.naja.TICK";

  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    for (int id : ids) WidgetRenderer.update(context, manager, id);
    AlarmScheduler.schedule(context);
    AlarmScheduler.scheduleTick(context);
  }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int widgetId, Bundle newOptions) {
    // The user resized it: the layout may need to switch between compact and full.
    WidgetRenderer.update(context, manager, widgetId);
  }

  @Override
  public void onReceive(Context context, Intent intent) {
    super.onReceive(context, intent);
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
    int[] ids = manager.getAppWidgetIds(new android.content.ComponentName(context, PrayerWidgetProvider.class));
    for (int id : ids) WidgetRenderer.update(context, manager, id);
  }
}
