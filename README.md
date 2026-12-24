# نَجا | NAJA — المرحلة 1 (الأساس)

Next.js (App Router) + TypeScript + Tailwind + shadcn/ui، RTL كأساس، وقاعدة بيانات Supabase كاملة في SQL.

المرجع المعماري: `NAJA-Phase0-Architecture` (القسم 3 للـschema، القسم 5 للـdesign tokens).

## اللي اتبنى

| # | المخرج | الحالة |
|---|---|---|
| 1 | هيكل المشروع (Next 15 + TS + Tailwind v4 + shadcn/ui، App Router، RTL) | ✅ |
| 2 | Design tokens (light/dark، RTL/LTR) من القسم 5 بالبدائل المحسوبة | ✅ |
| 3 | Migrations: 50 جدول + indexes + RLS (98 policy) + triggers (42) | ✅ |
| 4 | Pipeline استيراد القرآن + صفحة `/quran/[surah]` | ✅ 114 سورة / 6236 آية |

**المرحلة 1.5 (بعد قرارات المالك):**

| # | المخرج | الحالة |
|---|---|---|
| 5 | `quran-simple` من Tanzil في `ayahs.text_uthmani_simple` (ملف منفصل، مش مولّد) | ✅ 6236 صف متطابق |
| 6 | `prayer_calculation_methods` من adhan-js | ✅ 12 طريقة، الافتراضي مصري |
| 7 | مواقيت الصلاة (حساب محلي + موقع + اختيار مدينة + طرق حساب) | ✅ |
| 8 | القبلة (اتجاه + بوصلة + fallback) | ✅ |
| 9 | الأذكار من مصدر مرخّص | ⏸ واقف على قرار بوابة المراجعة (HadeethEnc متاح ومتحقق) |

## لو مفيش وصول لـpsql (خطة بديلة)
1. افتح Supabase → SQL Editor → الزق **`supabase/apply-all.sql`** كله → Run. (15 migration في ملف واحد، آمن لو اتزق مرتين — بيعمل notice ومش بيكسر.)
2. الزق **`supabase/verify.sql`** → بيرجّع صف واحد: `tables=50`, `policies=98`, `triggers=42`, `tables_without_rls=0`.
3. الملفان مولّدين من `supabase/migrations/` بـ`npm run supabase:build`، ومتحققين بـ`npm run supabase:test` (تطبيق + إعادة تطبيق على PGlite).

## التشغيل

```bash
npm install
npm run db:validate     # 24 فحص على Postgres حقيقي (PGlite): migrations, RLS, triggers
npm run import:quran    # استيراد Tanzil + تحقق من العدّ + snapshot
npm run dev             # http://localhost:3000/quran
npm run build && npm start
```

## الهيكل

```
app/                    App Router: / , /quran , /quran/[surah] , /licenses
app/globals.css         design tokens (CSS vars + @theme inline)
components/ui/          shadcn primitives (button, card, badge)
components/quran/       reader controls (font scale 1-6)
components/shared/      attribution note (من content_sources.attribution_text)
lib/quran.ts            طبقة القراءة (snapshot → هي نفس شكل جداول surahs/ayahs)
supabase/migrations/    13 ملف SQL: enums, 50 جدول, triggers, RLS, views
supabase/seed/          بيانات مرجعية مولّدة (السور + سجل الترخيص)
scripts/import-quran.mjs       pipeline الاستيراد
scripts/validate-schema.mjs    فحص الـschema والـRLS
scripts/screenshot.mjs         لقطات من السيرفر الشغّال
scripts/generate-reference-data.mjs  طرق الحساب من adhan-js + قائمة المدن من GeoNames
scripts/compare-prayer-times.mjs     مقارنة الحساب المحلي بـAlAdhan (تحقق)
data/tanzil/            ملفات المصدر كما نزلت (نص + metadata)
data/generated/         snapshot + تقرير الاستيراد (مولّدة، مش في git)
licenses/               نصوص التراخيص (Tanzil notice, OFL fonts)
```

## المصدر والترخيص

- النص: **Tanzil Quran Text (Uthmani, Version 1.1)** — CC BY 3.0، نسخ حرفي فقط، التعديل ممنوع. البصمة `bf4f57b9…312c8` مسجّلة في `content_sources` ومعروضة في الصفحة.
- الإحداثيات البنيوية (جزء/حزب/ربع/صفحة/سجدة): من `quran-data.xml` بتاع Tanzil نفسه.
- الخط: **Amiri Quran** (SIL OFL 1.1) لنص المصحف، **IBM Plex Sans Arabic** (OFL) للواجهة.
- النص البسيط للبحث: **Tanzil Quran Text (Simple)** — نفس الترخيص، ملف منفصل، مشتقّ من المصدر لا من النص العثماني.
- المواقيت: **adhan-js** (MIT) — كل معاملات الطرق منسوخة من `CalculationMethod` في المكتبة.
- المدن: **GeoNames cities15000** (CC BY 4.0) — 6296 مدينة ≥ 100 ألف نسمة.

## قرارات وانحرافات موثّقة

1. **الداتابيز الحقيقية متصلة الآن** (Supabase، 15 migration مطبَّقة، والبيانات مستوردة). الـmigrations بتتحقق محليًا على PGlite (Postgres 19 WASM) كـharness قبل التطبيق. التطبيق بيقرأ من Postgres لما `NEXT_PUBLIC_SUPABASE_URL` و`SUPABASE_SERVICE_ROLE_KEY` موجودين، ويرجع لملفات `data/generated/*.snapshot.json` لو مش موجودين — والفرق بينهم مكشوف من `/api/status`.
2. **`bookmarks.entity_id` و`content_error_reports.entity_id` بقوا `text` مش `uuid`** — في المستند `entity_id uuid` مع `entity_type` فيه `'ayah'`، وid الآية عدد صحيح (1..6236)، فالـuuid مستحيل يشتغل. تم التصحيح مع تعليق في الـmigration.
3. **`articles."references"` بين علامات تنصيص** — `REFERENCES` كلمة محجوزة في Postgres، مش ممكن تُستخدم كاسم عمود بدون quoting.
4. **`ayahs.text_uthmani_simple` فاضل NULL** — محتاج ملف النص «البسيط» من Tanzil؛ مرفوض يتولّد محليًا (ده تعديل على النص).
5. **`high_latitude_rule` مثبّت على `MiddleOfTheNight`** في `lib/prayer.ts` (مطابق لافتراضي adhan-js)؛ العمود موجود في `prayer_preferences` لكن الواجهة لسه مش بتعرضه.
6. **خط KFGQPC Uthmanic Hafs مش مستخدم** — المستند بيشترط استخدام الخط مع **نصه المطابق** من حزمة QuranEnc `Hafs_20`؛ إحنا مستوردين نص Tanzil، فاستخدام Amiri Quran هو الاختيار المتسق.
7. **مفيش monorepo (pnpm/turborepo) في المرحلة 1** — مش محتاج قبل وجود تطبيق الموبايل و`packages/shared`.
8. **shadcn primitives مكتوبة بنفس نمط shadcn** (button/card/badge) و`components.json` جاهز لـ`npx shadcn add` — الـCLI التفاعلي مش هيشتغل في البيئة دي.

## المصادقة (Auth)

- تسجيل / دخول / خروج بالبريد وكلمة المرور عبر Supabase Auth، وجلسة على السيرفر بكوكيز `HttpOnly` عن طريق `@supabase/ssr`، والتجديد في `middleware.ts`.
- صفحة `/account` محمية: بتقرأ بروفايل المستخدم من `public.profiles` تحت RLS، وبتسمح بتعديل الاسم وتسجيل الخروج.
- `/api/status` مسار قراءة فقط لإثبات إن النشر بيقرأ من الداتابيز: `dataSource` + عدّادات PostgREST حقيقية + `dbRoundTripMs` (وبيرجّع 503 لو الداتابيز وقعت).
- التفاصيل وإعدادات لوحة Supabase وخطوات ما قبل الإطلاق: [`docs/auth.md`](docs/auth.md).

### ⚠️ قبل الإطلاق العام

**تأكيد البريد (Confirm email) مقفول حاليًا للسرعة، ولازم يترجع ON قبل ما الموقع يبقى للناس.** الخطوات في `docs/auth.md`.

## البحث في القرآن

- `/quran/search` بيدوّر في النص المستورد بعد تطبيع عربي مطابق لدالة `public.normalize_arabic` (نسخة JS في `lib/arabic.ts`، ومتحقَّق منها مقابل نفس الـDDL في `npm run test:arabic`).
- المطابقة بتتجاهل التشكيل واختلاف أ/إ/آ/ٱ وى/ي وة/ه وؤ/و وئ/ء، فالبحث عن «ابراهيم» بيلاقي «إِبْرَاهِيمُ».
- البحث قراءة فقط: مابيعدّلش النص العثماني ومابيكتبش أي صف.

<!-- build marker: cache split check -->

## Data generated from licensed sources

`public/data/tafsir/saadi/` (114 files) and `public/data/tafsir/saadi.json` are generated by
`scripts/import-tafsir.mjs` from QuranEnc.com (tafsir as-Saadi, version 1.0.0). The text is
reproduced unmodified and credited in the UI, as the publisher's terms require.

They are committed for now so a deploy needs no network fetch. They are build artifacts of that
script, not authored content: if the repository should stay small, drop them from git and run the
script in CI before `next build`.
