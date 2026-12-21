# المصادقة (Auth)

## نظرة عامة

- **المزوّد:** Supabase Auth (بريد + كلمة مرور).
- **المفتاح المستخدم:** `NEXT_PUBLIC_SUPABASE_ANON_KEY` (المفتاح الـpublishable). كل قراءة/كتابة تحت الجلسة بتمرّ على **RLS** بصلاحية المستخدم نفسه.
- **مفتاح `service_role`** يُستخدم فقط في مسارات قراءة المحتوى على السيرفر (`lib/supabase-server.ts`) وفي سكربتات الاستيراد. **ممنوع** يوصل لأي bundle للمتصفح، وممنوع يتسمّى `NEXT_PUBLIC_*`.
- **إدارة الجلسة:** كوكيز `HttpOnly` عن طريق `@supabase/ssr`. التوكن بيتجدّد في `middleware.ts`، والتحقق من المستخدم بيتم بـ`auth.getUser()` (اتصال بسيرفر المصادقة) مش بالاعتماد على الكوكي لوحده.

## المسارات

| المسار | النوع | الوظيفة |
|---|---|---|
| `/auth/sign-up` | صفحة + Server Action | إنشاء حساب: الاسم + البريد + كلمة المرور (8 أحرف على الأقل). |
| `/auth/sign-in` | صفحة + Server Action | تسجيل الدخول. |
| `/auth/callback` | Route Handler | تبادل `code` بجلسة — للروابط اللي Supabase بيبعتها (تأكيد بريد، استعادة كلمة مرور). مش مستخدم حاليًا لأن تأكيد البريد مقفول. |
| `/account` | صفحة محمية | بروفايل المستخدم من جدول `public.profiles` + تعديل الاسم + تسجيل الخروج. |
| `/api/status` | Route Handler (قراءة فقط) | إثبات إن النشر بيقرأ من الداتابيز: `dataSource` + عدّادات حقيقية من PostgREST + `dbRoundTripMs`. |

الحماية في `middleware.ts`: `/account*` من غير جلسة → تحويل لـ`/auth/sign-in?next=/account`؛ و`/auth/sign-in` و`/auth/sign-up` لمستخدم داخل → تحويل لـ`/account`.

## البروفايل

جدول `public.profiles` بيتعمل تلقائيًا مع كل مستخدم جديد عن طريق trigger `on_auth_user_created` → `public.handle_new_user()` (في `supabase/migrations/0002_identity_access.sql`). الاسم المبدئي = `display_name` من `raw_user_meta_data`، أو الجزء اللي قبل `@` في البريد.

سياسات RLS: `profiles_select_own` / `profiles_update_own` — المستخدم بيقرأ ويعدّل صفّه هو بس.

## إعدادات Supabase المطلوبة

| المكان | القيمة |
|---|---|
| Authentication → Sign In / Providers → Email | Email provider = ON، **Confirm email = OFF** (مؤقتًا)، Allow new users to sign up = ON |
| Authentication → URL Configuration → Site URL | `https://naja-ten.vercel.app` |
| Authentication → URL Configuration → Redirect URLs | **الإنتاج:** `https://naja-ten.vercel.app/auth/callback` (مسار محدد، مش wildcard). **التطوير:** `http://localhost:3000/**` |

## ⚠️ قبل الإطلاق العام — إلزامي

**تأكيد البريد لازم يترجع ON.** حاليًا مقفول للسرعة في التطوير، ومعناه إن أي حد يقدر يسجّل بأي بريد حتى لو مش بتاعه. قبل ما الموقع يبقى للناس:

1. Authentication → Sign In / Providers → Email → **Confirm email = ON** → Save.
   لو الإيميل لسه مش جاهز، الحل المؤقت هو **قفل التسجيل** بدل سيبانه مفتوح: نفس الصفحة → **Allow new users to sign up = OFF** (الدخول للحسابات الموجودة بيفضل شغال).
2. Authentication → URL Configuration → Redirect URLs: اتأكد إن الإنتاج فيه `https://naja-ten.vercel.app/auth/callback` بالمسار المحدد، وشيل `https://naja-ten.vercel.app/**` (الـwildcard بيسمح بأي مسار كهدف تحويل، وده مش محتاجينه).
3. Authentication → Email Templates → راجع قالب «Confirm signup» (عربي).
4. جرّب الدورة كاملة: تسجيل → استلام رابط → `/auth/callback` → جلسة → `/account`.

الكود جاهز للحالتين: لو التأكيد مفتوح، `signUp` مش بيرجّع جلسة، والصفحة بتحوّل لـ`/auth/sign-in?e=check_email` وتقول للمستخدم يفتح الرابط. مفيش تغيير كود مطلوب.

## متغيرات البيئة

```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable key>
SUPABASE_SERVICE_ROLE_KEY=<secret key — server only, never NEXT_PUBLIC>
```

من غير الأول والتاني، صفحات الدخول بتظهر برسالة «الدخول مش متظبّط» وبتفضل مقفولة — والباقي بيشتغل عادي.
