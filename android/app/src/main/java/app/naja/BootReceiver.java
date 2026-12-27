package app.naja;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Alarms do not survive a reboot or an app update; put the next one back and
 * redraw every widget, so a launcher holding a stale binding after an update
 * does not keep showing an empty box.
 */
public class BootReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context context, Intent intent) {
    // Channels too: after an update/reboot they must exist before any
    // re-armed alarm fires, even if the app is never opened.
    try { NotificationChannels.createAll(context); } catch (Exception ignored) {}
    PrayerWidgetProvider.refreshAll(context);
  }
}
