package app.naja;

/** The six times as a list, next one highlighted, with the countdown on top. */
public class PrayerTimesWidgetProvider extends WidgetProviderBase {
  @Override
  protected WidgetRenderer.Kind kind() {
    return WidgetRenderer.Kind.TIMES;
  }
}
