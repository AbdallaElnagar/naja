package app.naja;

/** A dhikr or ayah that changes once a day, with shortcuts to azkar and tasbih. */
public class DailyDhikrWidgetProvider extends WidgetProviderBase {
  @Override
  protected WidgetRenderer.Kind kind() {
    return WidgetRenderer.Kind.DHIKR;
  }
}
