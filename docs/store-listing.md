# NAJA — store listing (Google Play / App Store)

Assets in `docs/store/`:

- `feature-graphic-1024x500.png` — Play feature graphic, 1024×500.
- App icon: `public/icons/icon-512.png` (512×512).
- Phone screenshots: not captured yet. The capture scripts exist
  (`scripts/screenshot.mjs`, `scripts/shots-home-app.mjs`, puppeteer-core +
  Chrome, phone viewport) but headless Chrome cannot launch in the current
  build environment, so no screenshots were fabricated. On a machine with
  Chrome: run the app, then capture at 1080×1920 (viewport 540×960,
  deviceScaleFactor 2) — suggested set: 01 home (prayer hero + verse of the
  day), 02 mushaf page, 03 prayer times, 04 azkar, 05 qibla, 06 sections grid.
  Save them under `docs/store/screenshots/`.

Listing facts:

- Package / bundle id: `app.naja`
- Category: Lifestyle (or Books & Reference)
- Price: Free, no ads, no in-app purchases
- Contact email: abdalla.elnagar.dev@gmail.com
- Privacy policy URL: https://naja-ten.vercel.app/privacy
- Account deletion URL (web): https://naja-ten.vercel.app/delete-account
  (in-app: Settings → «حذف الحساب نهائيًا», or My account → Delete account permanently)
- Data safety summary: optional account (email, display name), optional
  approximate/precise location for prayer times and qibla (only with
  permission, never background, never sold), bookmarks/progress synced only
  if signed in, push subscription id if notifications are enabled. No ads,
  no analytics, no tracking, no data sold. Data encrypted in transit;
  account and server data deletable in-app and on the web.

---

## العربية (ar)

### اسم التطبيق (30 حرف كحد أقصى)

نَجا — القرآن والأذكار

### الوصف المختصر (80 حرف كحد أقصى)

المصحف والأذكار ومواقيت الصلاة والأذان والقبلة — مجاني، بلا إعلانات ولا تتبّع

### الوصف الكامل (4000 حرف كحد أقصى)

نَجا رفيقك اليومي مع القرآن والذكر والصلاة — تطبيق مجاني بالكامل، بلا إعلانات، وبلا اشتراكات، وبلا تتبّع.

المصحف والتلاوة
• المصحف كاملًا برسم عثماني واضح، صفحة بصفحة أو تمريرًا، مع بحث فوري في الآيات
• المصحف المجود وتلاوات مرتلة بأصوات مشاري العفاسي ومحمود الحصري ومحمد صديق المنشاوي وعبد الباسط عبد الصمد وماهر المعيقلي
• تنزيل السور للاستماع بدون إنترنت، وموضع قراءة محفوظ تكمل منه دايمًا
• علامات على الآيات، وورد يومي وختمة تتابع تقدمك فيها

التعلم
• تعليم التجويد: دروس ومتون (تحفة الأطفال والجزرية)
• دروس الشيخ أمجد سمير اليومية من قناته الرسمية على يوتيوب، مع متابعة تقدمك
• أحاديث موثقة بالمصدر والدرجة، وسيرة نبوية، واقتباسات

الذكر والدعاء
• أذكار الصباح والمساء والنوم وما بعد الصلاة، بعدّاد وتقدم يومي
• أدعية مصنفة بالمصدر، ورقية شرعية
• مسبحة إلكترونية بأذكار وأهداف

الصلاة
• مواقيت صلاة دقيقة لمدينتك أو موقعك، بطرق حساب متعددة ومذهبين للعصر
• تنبيه الأذان بصوت تختاره لكل صلاة، وتذكير قبل الوقت، وساعات سكوت ليلية لا تحجب أذان الفجر
• اتجاه القبلة بالبوصلة، وتقويم هجري، وودجت للشاشة الرئيسية
• راديو القرآن الكريم بثًا مباشرًا من محطات متعددة

خصوصيتك محفوظة
• التطبيق يعمل بالكامل من غير حساب، وبياناتك على جهازك
• الحساب اختياري للمزامنة والإشعارات، وتقدر تحذفه نهائيًا من داخل التطبيق في أي وقت
• لا إعلانات، لا أدوات تحليلات، لا بيع بيانات

نَجا مشروع مجاني غير ربحي، ومصادر كل نص ديني موثقة داخل التطبيق في صفحة «المصادر والتراخيص».

---

## English (en)

### App name (30 characters max)

NAJA — Quran & Adhkar

### Short description (80 characters max)

Quran, adhkar, prayer times, adhan and qibla — free, no ads, no tracking

### Full description (4000 characters max)

NAJA is your daily companion for Quran, dhikr and prayer — completely free, with no ads, no subscriptions and no tracking.

Quran and recitation
• The full mushaf in clear Uthmani script, page by page or scrolling, with instant verse search
• Mujawwad and murattal recitations by Mishary Alafasy, Mahmoud Al-Hussary, Muhammad Siddiq Al-Minshawi, Abdul Basit Abdul Samad and Maher Al-Muaiqly
• Download surahs for offline listening, with your reading position always saved
• Verse bookmarks, a daily wird and a khatma tracker

Learning
• Tajweed lessons and classical texts (Tuhfat al-Atfal and Al-Jazariyya)
• Daily lessons by Sheikh Amjad Samir from his official YouTube channel, with progress tracking
• Hadith with source and grading, seerah, and quotes

Dhikr and dua
• Morning, evening, sleep and after-prayer adhkar, with counters and daily progress
• Categorised duas with sources, and ruqyah
• A digital tasbih with adhkar and goals

Prayer
• Accurate prayer times for your city or location, with multiple calculation methods and both Asr madhhabs
• Adhan alerts in a voice you choose for each prayer, a reminder before the time, and night quiet hours that never block the Fajr adhan
• Qibla compass, Hijri calendar, and a home-screen widget
• Live Quran radio from several stations

Your privacy is protected
• The app works fully without an account, and your data stays on your device
• An account is optional, for sync and notifications, and can be permanently deleted in the app at any time
• No ads, no analytics, no selling data

NAJA is a free non-profit project; the source of every religious text is documented in the app under “Sources and licences”.
