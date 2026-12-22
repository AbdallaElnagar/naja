package app.naja;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;

/** Receives the widget lifecycle and every refresh trigger. */
public class PrayerWidgetProvider extends AppWidgetProvider {
  public static final String ACTION_REFRESH = "app.naja.REFRESH";

  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    for (int id : ids) WidgetRenderer.update(context, manager, id);
    AlarmScheduler.schedule(context);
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
    }
  }

  public static void refreshAll(Context context) {
    AppWidgetManager manager = AppWidgetManager.getInstance(context);
    int[] ids = manager.getAppWidgetIds(new android.content.ComponentName(context, PrayerWidgetProvider.class));
    for (int id : ids) WidgetRenderer.update(context, manager, id);
    AlarmScheduler.schedule(context);
  }
}
