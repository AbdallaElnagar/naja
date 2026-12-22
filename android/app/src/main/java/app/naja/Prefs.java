package app.naja;

import android.content.Context;
import android.content.SharedPreferences;

/** The prayer settings the widget needs, mirrored from the web app. */
public final class Prefs {
  private static final String FILE = "naja";
  public static final String KEY_LAT = "lat";
  public static final String KEY_LON = "lon";
  public static final String KEY_CITY = "city";
  public static final String KEY_METHOD = "method";
  public static final String KEY_MADHAB = "madhab";

  private Prefs() {}

  public static SharedPreferences of(Context context) {
    return context.getSharedPreferences(FILE, Context.MODE_PRIVATE);
  }

  public static double lat(Context context) {
    return Double.longBitsToDouble(of(context).getLong(KEY_LAT, Double.doubleToLongBits(30.0444)));
  }

  public static double lon(Context context) {
    return Double.longBitsToDouble(of(context).getLong(KEY_LON, Double.doubleToLongBits(31.2357)));
  }

  public static String city(Context context) {
    return of(context).getString(KEY_CITY, "القاهرة");
  }

  public static String method(Context context) {
    return of(context).getString(KEY_METHOD, "EGYPTIAN");
  }

  public static String madhab(Context context) {
    return of(context).getString(KEY_MADHAB, "SHAFI");
  }

  public static void save(Context context, double lat, double lon, String city, String method, String madhab) {
    of(context).edit()
        .putLong(KEY_LAT, Double.doubleToLongBits(lat))
        .putLong(KEY_LON, Double.doubleToLongBits(lon))
        .putString(KEY_CITY, city)
        .putString(KEY_METHOD, method)
        .putString(KEY_MADHAB, madhab)
        .apply();
  }
}
