package app.naja;

/**
 * The original widget: next prayer and countdown, growing into the six times
 * as the user resizes it. It also answers the shared refresh broadcasts.
 */
public class PrayerWidgetProvider extends WidgetProviderBase {
  @Override
  protected WidgetRenderer.Kind kind() {
    return WidgetRenderer.Kind.AUTO;
  }
}
