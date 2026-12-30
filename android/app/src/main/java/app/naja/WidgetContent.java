package app.naja;

import android.os.Build;

import java.util.Calendar;
import java.util.Locale;

/**
 * The non-prayer content the widgets show: the Hijri date, the qibla bearing
 * from the saved city, and a dhikr/ayah that rotates once a day. Everything is
 * computed on the device; no network, no new permissions.
 */
public final class WidgetContent {
  private static final String[] HIJRI_MONTHS = {
    "محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
    "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"
  };

  private static final String[] COMPASS = {
    "شمال", "شمال شرق", "شرق", "جنوب شرق", "جنوب", "جنوب غرب", "غرب", "شمال غرب"
  };

  /** Kaaba coordinates, the same reference the web qibla page uses. */
  private static final double KAABA_LAT = 21.4225;
  private static final double KAABA_LON = 39.8262;

  private WidgetContent() {}

  // ---------------------------------------------------------------- Hijri date

  /** "27 جمادى الآخرة 1448 هـ" — Latin digits, like the rest of the app. */
  public static String hijriLabel(long now) {
    int[] parts = hijriParts(now);
    if (parts == null) return "";
    int month = Math.max(1, Math.min(12, parts[1]));
    return String.format(Locale.US, "%d %s %d هـ", parts[2], HIJRI_MONTHS[month - 1], parts[0]);
  }

  /** {year, month 1-12, day}. Umalqura via ICU where available (matches the site). */
  static int[] hijriParts(long now) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      try {
        android.icu.util.Calendar calendar = android.icu.util.Calendar.getInstance(
            android.icu.util.ULocale.forLanguageTag("ar-SA-u-ca-islamic-umalqura"));
        calendar.setTimeInMillis(now);
        return new int[] {
          calendar.get(android.icu.util.Calendar.YEAR),
          calendar.get(android.icu.util.Calendar.MONTH) + 1,
          calendar.get(android.icu.util.Calendar.DAY_OF_MONTH)
        };
      } catch (Throwable ignored) {
        // Fall through to the arithmetic calendar below.
      }
    }
    return arithmeticHijri(now);
  }

  /**
   * Arithmetic (tabular) Islamic calendar, the pre-ICU fallback. It can differ
   * from Umalqura by a day around month boundaries; it only runs on API 23.
   */
  static int[] arithmeticHijri(long now) {
    Calendar calendar = Calendar.getInstance();
    calendar.setTimeInMillis(now);
    int year = calendar.get(Calendar.YEAR);
    int month = calendar.get(Calendar.MONTH) + 1;
    int day = calendar.get(Calendar.DAY_OF_MONTH);
    // Julian day number (Fliegel-Van Flandern), then the Kuwaiti algorithm.
    long jdn = (1461L * (year + 4800 + (month - 14) / 12)) / 4
        + (367L * (month - 2 - 12L * ((month - 14) / 12))) / 12
        - (3L * ((year + 4900 + (month - 14) / 12) / 100)) / 4
        + day - 32075;
    long l = jdn - 1948440 + 10632;
    long n = (l - 1) / 10631;
    l = l - 10631 * n + 354;
    long j = ((10985 - l) / 5316) * ((50 * l) / 17719) + (l / 5670) * ((43 * l) / 15238);
    l = l - ((30 - j) / 15) * ((17719 * j) / 50) - (j / 16) * ((15238 * j) / 43) + 29;
    long hijriMonth = (24 * l) / 709;
    long hijriDay = l - (709 * hijriMonth) / 24;
    long hijriYear = 30 * n + j - 30;
    return new int[] {(int) hijriYear, (int) hijriMonth, (int) hijriDay};
  }

  // --------------------------------------------------------------------- Qibla

  /** Initial great-circle bearing to the Kaaba, degrees clockwise from north. */
  public static double qiblaBearing(double lat, double lon) {
    double phi1 = Math.toRadians(lat);
    double phi2 = Math.toRadians(KAABA_LAT);
    double deltaLambda = Math.toRadians(KAABA_LON - lon);
    double y = Math.sin(deltaLambda);
    double x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda);
    double bearing = Math.toDegrees(Math.atan2(y, x));
    return (bearing + 360.0) % 360.0;
  }

  /** "136° · جنوب شرق" */
  public static String qiblaLabel(double lat, double lon) {
    double bearing = qiblaBearing(lat, lon);
    int point = (int) Math.round(bearing / 45.0) % 8;
    return String.format(Locale.US, "%d° · %s", Math.round(bearing), COMPASS[point]);
  }

  // ------------------------------------------------------------- Daily dhikr

  public static final class DailyItem {
    public final String title;
    public final String text;
    public final String source;

    DailyItem(String title, String text, String source) {
      this.title = title;
      this.text = text;
      this.source = source;
    }
  }

  /**
   * Short, well-known adhkar and ayahs with their references, rotated by the
   * day of the year so every widget on the phone agrees and it changes at
   * midnight without any stored state.
   */
  private static final DailyItem[] DAILY = {
    new DailyItem("ذكر اليوم", "سُبْحَانَ اللهِ وَبِحَمْدِهِ", "مائة مرة · متفق عليه"),
    new DailyItem("آية اليوم", "أَلَا بِذِكْرِ اللهِ تَطْمَئِنُّ الْقُلُوبُ", "سورة الرعد · 28"),
    new DailyItem("ذكر اليوم", "لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ", "مائة مرة · متفق عليه"),
    new DailyItem("آية اليوم", "إِنَّ مَعَ الْعُسْرِ يُسْرًا", "سورة الشرح · 6"),
    new DailyItem("ذكر اليوم", "أَسْتَغْفِرُ اللهَ وَأَتُوبُ إِلَيْهِ", "مائة مرة · متفق عليه"),
    new DailyItem("آية اليوم", "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي", "سورة البقرة · 152"),
    new DailyItem("ذكر اليوم", "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ", "كنز من كنوز الجنة · متفق عليه"),
    new DailyItem("آية اليوم", "وَقُل رَّبِّ زِدْنِي عِلْمًا", "سورة طه · 114"),
    new DailyItem("ذكر اليوم", "سُبْحَانَ اللهِ وَالْحَمْدُ لِلَّهِ وَاللهُ أَكْبَرُ", "ثلاثًا وثلاثين · متفق عليه"),
    new DailyItem("آية اليوم", "حَسْبُنَا اللهُ وَنِعْمَ الْوَكِيلُ", "سورة آل عمران · 173"),
    new DailyItem("ذكر اليوم", "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ", "الصلاة على النبي ﷺ"),
    new DailyItem("آية اليوم", "ادْعُونِي أَسْتَجِبْ لَكُمْ", "سورة غافر · 60"),
    new DailyItem("ذكر اليوم", "رَضِيتُ بِاللهِ رَبًّا وَبِالْإِسْلَامِ دِينًا", "ثلاث مرات · رواه أبو داود والترمذي"),
    new DailyItem("آية اليوم", "إِنَّ اللهَ مَعَ الصَّابِرِينَ", "سورة البقرة · 153"),
  };

  private static final DailyItem[] HADITH = {
    new DailyItem("حديث اليوم", "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ", "متفق عليه"),
    new DailyItem("حديث اليوم", "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ", "رواه البخاري"),
    new DailyItem("حديث اليوم", "الطُّهُورُ شَطْرُ الْإِيمَانِ", "رواه مسلم"),
    new DailyItem("حديث اليوم", "مَنْ غَدَا إِلَى الْمَسْجِدِ أَوْ رَاحَ أَعَدَّ اللهُ لَهُ فِي الْجَنَّةِ نُزُلًا", "متفق عليه"),
    new DailyItem("حديث اليوم", "أَحَبُّ الأَعْمَالِ إِلَى اللهِ أَدْوَمُهَا وَإِنْ قَلَّ", "متفق عليه"),
    new DailyItem("حديث اليوم", "لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ", "متفق عليه"),
    new DailyItem("حديث اليوم", "مَنْ صَلَّى الْبَرْدَيْنِ دَخَلَ الْجَنَّةَ", "متفق عليه"),
  };
  private static final DailyItem[] AYAH = {
    new DailyItem("آية اليوم", "أَلَا بِذِكْرِ اللهِ تَطْمَئِنُّ الْقُلُوبُ", "سورة الرعد · 28"),
    new DailyItem("آية اليوم", "إِنَّ مَعَ الْعُسْرِ يُسْرًا", "سورة الشرح · 6"),
    new DailyItem("آية اليوم", "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي", "سورة البقرة · 152"),
    new DailyItem("آية اليوم", "وَقُل رَّبِّ زِدْنِي عِلْمًا", "سورة طه · 114"),
    new DailyItem("آية اليوم", "إِنَّ اللهَ مَعَ الصَّابِرِينَ", "سورة البقرة · 153"),
    new DailyItem("آية اليوم", "ادْعُونِي أَسْتَجِبْ لَكُمْ", "سورة غافر · 60"),
    new DailyItem("آية اليوم", "وَمَنْ يَتَّقِ اللهَ يَجْعَلْ لَهُ مَخْرَجًا", "سورة الطلاق · 2"),
  };
  // رسالة اليوم: original motivational reminders written for Naja, not
  // attributed hadith/quotations — the source line says so plainly.
  private static final DailyItem[] QUOTE = {
    new DailyItem("رسالة اليوم", "صلاتك موعدك الثابت مع ربنا، حافظ عليها في وقتها وقلبك هيهدى", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "اقرأ ولو صفحة من القرآن كل يوم، الاستمرار أهم من الكمية", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "الاستغفار بيفتح أبواب مقفولة، خليه على لسانك طول اليوم", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "الصدقة ما بتنقصش مالك، دي بتفتح باب رزق وبركة", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "حافظ على أذكار الصباح والمساء، دي حصنك وطمأنينتك", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "ما تأجلش التوبة، باب ربنا مفتوح وخطوة صادقة بداية كفاية", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "برّ والديك باب كبير للرضا، مكالمة قصيرة النهاردة تسعدهم وتسعدك", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "ركعتين في هدوء الليل ممكن يغيّروا حالك، جرّب قبل الفجر ولو بدقايق", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "سامح وسيب حقك عند ربنا، قلبك هيبقى أخف ونومك أهدى", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "احرص على صلاة الفجر في وقتها، بداية اليوم بطاعة بتظبط اليوم كله", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "كلمة طيبة لحد محتاجها ممكن تكون سبب في فرج ليه وليك", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "توكّل على ربنا بعد ما تاخد بالأسباب، وسيب النتيجة عليه واطمّن", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "صل رحمك ولو برسالة، الصلة بتشرح القلب", "تذكرة من نَجا"),
    new DailyItem("رسالة اليوم", "اشكر ربنا على نعمة واحدة النهاردة، الشكر بيزيد النعم", "تذكرة من نَجا"),
  };
  private static DailyItem pick(DailyItem[] items, long now) {
    Calendar c = Calendar.getInstance(); c.setTimeInMillis(now);
    int seed = c.get(Calendar.YEAR) * 366 + c.get(Calendar.DAY_OF_YEAR);
    return items[((seed % items.length) + items.length) % items.length];
  }
  public static DailyItem hadith(long now) { return pick(HADITH, now); }
  public static DailyItem ayah(long now) { return pick(AYAH, now); }
  public static DailyItem quote(long now) { return pick(QUOTE, now); }

  public static DailyItem daily(long now) {
    Calendar calendar = Calendar.getInstance();
    calendar.setTimeInMillis(now);
    // Manual modulo: Math.floorMod is API 24 and minSdk is 23.
    int seed = calendar.get(Calendar.YEAR) * 366 + calendar.get(Calendar.DAY_OF_YEAR);
    int index = ((seed % DAILY.length) + DAILY.length) % DAILY.length;
    return DAILY[index];
  }
}
