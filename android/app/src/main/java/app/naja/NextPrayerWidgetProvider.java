package app.naja;

/** Compact 2x2: next prayer, countdown, Hijri date. */
public class NextPrayerWidgetProvider extends WidgetProviderBase {
  @Override
  protected WidgetRenderer.Kind kind() {
    return WidgetRenderer.Kind.NEXT;
  }
}
