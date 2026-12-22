package app.naja;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** A prayer just arrived: redraw the widget and arm the next alarm. */
public class PrayerAlarmReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context context, Intent intent) {
    PrayerWidgetProvider.refreshAll(context);
  }
}
