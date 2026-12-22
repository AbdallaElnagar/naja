package app.naja;

import com.batoulapps.adhan.CalculationMethod;
import com.batoulapps.adhan.CalculationParameters;
import com.batoulapps.adhan.Coordinates;
import com.batoulapps.adhan.HighLatitudeRule;
import com.batoulapps.adhan.Madhab;
import com.batoulapps.adhan.PrayerTimes;
import com.batoulapps.adhan.data.DateComponents;

import java.util.Calendar;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Prayer times computed on the device with adhan (the same reference algorithm
 * the site uses through adhan-js), so the widget needs no network.
 */
public final class PrayerCalc {
  public static final String[] NAMES = {"fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"};

  private PrayerCalc() {}

  private static CalculationParameters parameters(String method, String madhab) {
    CalculationMethod selected = CalculationMethod.MUSLIM_WORLD_LEAGUE;
    String wanted = normalize(method);
    for (CalculationMethod candidate : CalculationMethod.values()) {
      if (normalize(candidate.name()).equals(wanted)) {
        selected = candidate;
        break;
      }
    }
    CalculationParameters params = selected.getParameters();
    params.madhab = "hanafi".equalsIgnoreCase(madhab) ? Madhab.HANAFI : Madhab.SHAFI;
    params.highLatitudeRule = HighLatitudeRule.MIDDLE_OF_THE_NIGHT;
    return params;
  }

  /** "MuslimWorldLeague" / "MUSLIM_WORLD_LEAGUE" / "muslim world league" all match. */
  private static String normalize(String name) {
    return name == null ? "" : name.replaceAll("[^A-Za-z]", "").toUpperCase();
  }

  private static Date dayOf(Date when) {
    Calendar calendar = Calendar.getInstance();
    calendar.setTime(when);
    calendar.set(Calendar.HOUR_OF_DAY, 12);
    calendar.set(Calendar.MINUTE, 0);
    calendar.set(Calendar.SECOND, 0);
    calendar.set(Calendar.MILLISECOND, 0);
    return calendar.getTime();
  }

  public static Map<String, Long> times(double lat, double lon, String method, String madhab, Date when) {
    PrayerTimes times =
        new PrayerTimes(new Coordinates(lat, lon), DateComponents.from(dayOf(when)), parameters(method, madhab));
    Map<String, Long> out = new LinkedHashMap<>();
    out.put("fajr", times.fajr.getTime());
    out.put("sunrise", times.sunrise.getTime());
    out.put("dhuhr", times.dhuhr.getTime());
    out.put("asr", times.asr.getTime());
    out.put("maghrib", times.maghrib.getTime());
    out.put("isha", times.isha.getTime());
    return out;
  }

  /** The five prayers only: sunrise is not a prayer. */
  public static final String[] PRAYERS = {"fajr", "dhuhr", "asr", "maghrib", "isha"};

  /** Next prayer after now, with tomorrow's fajr when the day is over. */
  public static String next(double lat, double lon, String method, String madhab, long now) {
    Map<String, Long> today = times(lat, lon, method, madhab, new Date(now));
    for (String name : PRAYERS) {
      if (today.get(name) > now) return name;
    }
    return "fajr";
  }

  public static long nextAt(double lat, double lon, String method, String madhab, long now) {
    Map<String, Long> today = times(lat, lon, method, madhab, new Date(now));
    for (String name : PRAYERS) {
      if (today.get(name) > now) return today.get(name);
    }
    Map<String, Long> tomorrow = times(lat, lon, method, madhab, new Date(now + 24L * 3600L * 1000L));
    return tomorrow.get("fajr");
  }
}
