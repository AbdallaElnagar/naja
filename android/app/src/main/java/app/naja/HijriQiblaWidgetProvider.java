package app.naja;

/** Hijri date large, qibla bearing from the saved city, next prayer below. */
public class HijriQiblaWidgetProvider extends WidgetProviderBase {
  @Override
  protected WidgetRenderer.Kind kind() {
    return WidgetRenderer.Kind.HIJRI_QIBLA;
  }
}
