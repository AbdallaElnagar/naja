import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'سياسة الخصوصية',
  description: 'إيه اللي نَجا بيخزّنه، فين، ومين يشوفه، وإزاي تحذف حسابك وبياناتك.',
};

const CONTACT = 'abdalla.elnagar.dev@gmail.com';
const UPDATED_AR = '27 ديسمبر 2026';
const UPDATED_EN = '27 December 2026';

/**
 * Privacy policy. Every statement here is checked against the code: what is
 * stored on device vs server, the location flow, and each third party the app
 * actually talks to (Supabase, Vercel, YouTube, the audio CDN and radio
 * stations, push providers). No analytics, ads or trackers exist to disclose.
 */
export default async function PrivacyPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  const blocks = ar
    ? [
        {
          title: 'مين إحنا',
          items: [
            'نَجا تطبيق وموقع إسلامي مجاني من تطوير عبد الله النجار. التطبيق بيشتغل بالكامل من غير حساب؛ الحساب اختياري للمزامنة والإشعارات بس.',
            `لأي سؤال عن الخصوصية أو بياناتك كلّمنا على ${CONTACT}.`,
          ],
        },
        {
          title: 'اللي بيتخزن على جهازك',
          items: [
            'المظهر (فاتح/داكن)، حجم النص، واللغة — في تخزين المتصفح/التطبيق وكوكيز تفضيلات بسيطة (المظهر واللغة بس).',
            'آخر موضع قراءة، العلامات المحلية، الورد اليومي وتقدّم الأذكار والدروس، وعدّاد المسبحة والختمة والتذكيرات.',
            'المدينة أو الموقع اللي اخترته للمواقيت والقبلة، وطريقة الحساب والمذهب.',
            'السور اللي نزّلتها للاستماع بدون إنترنت، ونص المصحف والأذكار المخزّن للعمل بدون إنترنت.',
            'كل ده على جهازك بس، ويمسحه «مسح جميع البيانات» في الإعدادات أو مسح التطبيق/بيانات الموقع.',
          ],
        },
        {
          title: 'الموقع الجغرافي',
          items: [
            'الموقع بيُستخدم لحساب مواقيت الصلاة واتجاه القبلة والأذان بس، ومفيش تتبّع مستمر ولا موقع في الخلفية.',
            'لو مفيش مدينة محفوظة، الصفحة الرئيسية ممكن تطلب إذن الموقع مرة واحدة؛ وزر «موقعي الحالي» في المواقيت والقبلة بيطلب الإذن لما تضغطه. تقدر ترفض وتختار مدينتك يدويًا، وكل حاجة هتشتغل.',
            'الإحداثيات بتتحفظ على جهازك. ولو مسجّل دخولك وغيّرت مكانك من صفحة المواقيت، الإحداثيات (أو المدينة) وطريقة الحساب بيتحفظوا في حسابك عشان إشعارات الأذان توصلك على مواقيتك.',
            'موقعك مش بيتباع ولا بيروح لأي طرف تالت غير حفظه في حسابك عند Supabase زي ما هو مكتوب تحت.',
          ],
        },
        {
          title: 'اللي بيتخزن على السيرفر (لو عملت حساب)',
          items: [
            'بريدك الإلكتروني وكلمة المرور — كلمة المرور محفوظة مشفّرة (hashed) عند Supabase ومش بنشوفها أبدًا.',
            'الاسم المعروض، اللغة، المنطقة الزمنية، وتاريخ إنشاء الحساب.',
            'المحفوظات، موضع القراءة وسجلّها، وتقدّم الأذكار والورد.',
            'إعدادات المواقيت: المدينة أو إحداثيات الموقع، طريقة الحساب، والمذهب.',
            'لو فعّلت الإشعارات: إعداداتها وأوقاتها، ومعرّف اشتراك الدفع لجهازك (endpoint ومفاتيحه، واسم/نوع الجهاز والمتصفح، والمنطقة الزمنية)، وسجل بوقت ونوع كل إشعار اتبعت لك عشان ما يتكررش.',
            'مفيش إعلانات، ولا أدوات تحليلات أو تتبّع، ولا بيع أو تأجير بيانات لأي حد.',
          ],
        },
        {
          title: 'الأطراف التالتة اللي التطبيق بيكلّمها',
          items: [
            'Supabase: تسجيل الدخول وقاعدة بيانات الحساب والمزامنة. بيخزّن بيانات حسابك المكتوبة فوق.',
            'Vercel: استضافة الموقع وتشغيل السيرفر. زي أي استضافة، بيشوف عنوان IP ونوع المتصفح وطلبات الصفحات في سجلات التشغيل.',
            'YouTube (Google): صور دروس أمجد سمير المصغّرة بتتحمّل من يوتيوب لما تفتح صفحة الدروس، والمشغّل نفسه (youtube-nocookie) مش بيتحمّل غير لما تضغط تشغيل. من لحظة التشغيل، يوتيوب بيستقبل عنوان IP ونوع جهازك وممكن يحط كوكيز حسب سياسة Google. فتح القناة بيخرجك من نَجا ليوتيوب.',
            'الصوتيات: التلاوات بتيجي من شبكة AlQuran Cloud (cdn.islamic.network) عن طريق سيرفر نَجا، فالطلب اللي بيروح لهم من سيرفرنا مش من حسابك. راديو القرآن بيشتغل مباشرة من خوادم المحطات (radio.xecod.com وRadioJar وqurango.net التابع لـ Mp3Quran وmp3islam)، فالمحطة بتشوف عنوان IP جهازك وقت التشغيل بس.',
            'خدمات الدفع بالإشعارات (Google FCM أو Mozilla أو Apple أو Microsoft حسب جهازك): بتشوف معرّف جهازك المشفّر ووقت الإرسال ونص الإشعار، ومش بتشوف حسابك ولا بياناتك.',
            'روابط المصادر والمطوّر بتفتح مواقع خارجية (زي GitHub وLinkedIn ومواقع المصادر) ودي ليها سياساتها الخاصة.',
          ],
        },
        {
          title: 'مدة الاحتفاظ',
          items: [
            'بيانات حسابك بتفضل موجودة طول ما حسابك موجود، عشان المزامنة تشتغل. مفيش حذف تلقائي بعد مدة.',
            'اشتراك دفع جهازك بيتمسح لما تقفل الإشعارات من الجهاز ده، أو لما الخدمة تبلّغنا إن الاشتراك انتهى، أو عند حذف الحساب.',
            'سجل الإشعارات المرسلة بيتمسح مع حذف الحساب.',
            'بعد حذف الحساب، سجلات التشغيل والنسخ الاحتياطية عند Vercel وSupabase بتتمسح حسب دورات المزوّدين، ومش بتُستخدم لأي غرض تاني.',
          ],
        },
        {
          title: 'حقوقك',
          items: [
            'تشوف بيانات حسابك وتعدّل اسمك المعروض من صفحة «حسابي».',
            'تحذف حسابك وكل بياناتك على السيرفر نهائيًا من «حسابي» ← «حذف الحساب نهائيًا»، أو من صفحة حذف الحساب على الويب — الحذف فوري.',
            `تطلب نسخة من بياناتك أو تصحيحها أو حذفها بالإيميل على ${CONTACT} من نفس بريد الحساب، وهنرد عادةً خلال 30 يوم.`,
            'تقفل الإشعارات وتلغي إذن الموقع في أي وقت من إعدادات جهازك أو متصفحك.',
          ],
        },
        {
          title: 'الأطفال',
          items: [
            'نَجا مش موجّه للأطفال أقل من 13 سنة (أو السن القانوني في بلدك)، ومش بنجمع بيانات أطفال عن قصد. الحساب محتاج بريد إلكتروني، والمحتوى الديني نفسه متاح من غير حساب.',
            `لو ولي أمر واكتشفت إن طفلك عمل حساب، كلّمنا على ${CONTACT} وهنحذفه.`,
          ],
        },
        {
          title: 'حذف بياناتك',
          items: [
            '«مسح جميع البيانات» في الإعدادات يمسح كل حاجة على الجهاز (بما فيها الكاش والتلاوات المنزّلة)، ومش بيمس حساب السيرفر.',
            'حذف الحساب من صفحة «حسابي» أو صفحة حذف الحساب بيمسح حسابك وكل بياناتك على السيرفر نهائيًا وبيعملك تسجيل خروج.',
            'الحذفين مستقلين: عشان تمسح كل حاجة، احذف الحساب وبعدين امسح بيانات الجهاز.',
          ],
        },
        {
          title: 'تغييرات السياسة',
          items: [
            'لو غيّرنا السياسة دي هنحدّث تاريخ «آخر تحديث» فوق، ولو التغيير جوهري هننبّه في التطبيق أو الموقع قبل ما يسري.',
          ],
        },
      ]
    : [
        {
          title: 'Who we are',
          items: [
            'NAJA is a free Islamic app and website developed by Abdalla Elnagar. It works fully without an account; an account is optional, for sync and notifications only.',
            `For any privacy or data question, contact us at ${CONTACT}.`,
          ],
        },
        {
          title: 'Stored on your device',
          items: [
            'Theme (light/dark), text size and language — in browser/app storage and simple preference cookies (theme and language only).',
            'Last reading position, local bookmarks, daily wird, azkar and lesson progress, tasbih and khatma counters, and reminders.',
            'The city or location you chose for prayer times and qibla, plus calculation method and madhab.',
            'Recitations you downloaded for offline listening, and the offline copy of the Quran and azkar text.',
            'All of this stays on your device and is removed by “Clear all data” in Settings, or by removing the app / clearing site data.',
          ],
        },
        {
          title: 'Location',
          items: [
            'Location is used only to calculate prayer times, qibla direction and adhan alerts. There is no continuous or background tracking.',
            'If no city is saved, the home page may ask for location permission once; the “My location” button in Prayer Times and Qibla asks when you press it. You can decline and pick your city manually — everything still works.',
            'Coordinates are saved on your device. If you are signed in and change your place in Prayer Times, the coordinates (or city) and calculation method are saved to your account so adhan notifications match your times.',
            'Your location is never sold, and goes to no third party beyond being stored in your account at Supabase as described below.',
          ],
        },
        {
          title: 'Stored on the server (if you create an account)',
          items: [
            'Your email and password — the password is stored hashed by Supabase and we never see it.',
            'Display name, language, time zone, and account creation date.',
            'Bookmarks, reading position and history, azkar and wird progress.',
            'Prayer settings: saved city or location coordinates, calculation method, and madhab.',
            'If you enable notifications: their settings and times, your device push subscription (endpoint and keys, device/browser label, time zone), and a log of when and what kind of notification was sent so it is not repeated.',
            'No ads, no analytics or tracking tools, and no selling or renting data to anyone.',
          ],
        },
        {
          title: 'Third parties the app talks to',
          items: [
            'Supabase: sign-in, the account database and sync. It stores the account data listed above.',
            'Vercel: website hosting and server runtime. Like any host, it sees IP address, browser type and page requests in operational logs.',
            'YouTube (Google): Amjad Samir lesson thumbnails load from YouTube when you open the lessons page; the player itself (youtube-nocookie) loads only when you press play. From that moment YouTube receives your IP address and device type and may set cookies under Google’s policy. Opening the channel leaves NAJA for YouTube.',
            'Audio: recitations come from the AlQuran Cloud network (cdn.islamic.network) through the NAJA server, so the request they receive is from our server, not your account. Quran radio plays directly from the stations’ servers (radio.xecod.com, RadioJar, qurango.net by Mp3Quran, and mp3islam), so the station sees your device IP address while it plays.',
            'Push notification services (Google FCM, Mozilla, Apple or Microsoft, depending on your device): they see your encrypted device endpoint, send time and notification text — never your account or data.',
            'Source and developer links open external sites (such as GitHub, LinkedIn and source websites) with their own policies.',
          ],
        },
        {
          title: 'Retention',
          items: [
            'Account data is kept while your account exists, so sync keeps working. There is no automatic deletion after a period.',
            'A device push subscription is removed when you turn notifications off on that device, when the service reports it expired, or when the account is deleted.',
            'The sent-notification log is deleted with the account.',
            'After account deletion, operational logs and backups at Vercel and Supabase are purged on the providers’ own cycles and are not used for anything else.',
          ],
        },
        {
          title: 'Your rights',
          items: [
            'View your account data and edit your display name on the “My account” page.',
            'Permanently delete your account and all server data from “My account” → “Delete account permanently”, or from the web delete-account page — deletion is immediate.',
            `Request a copy, correction or deletion of your data by emailing ${CONTACT} from the account email; we normally reply within 30 days.`,
            'Turn off notifications and revoke location permission at any time in your device or browser settings.',
          ],
        },
        {
          title: 'Children',
          items: [
            'NAJA is not directed at children under 13 (or the legal age in your country), and we do not knowingly collect children’s data. An account requires an email address; the religious content itself is available without an account.',
            `If you are a parent and find your child created an account, contact us at ${CONTACT} and we will delete it.`,
          ],
        },
        {
          title: 'Deleting your data',
          items: [
            '“Clear all data” in Settings removes everything on the device (caches and downloaded recitations included) and does not touch the server account.',
            'Deleting the account from “My account” or the delete-account page permanently removes your account and all server data and signs you out.',
            'The two are independent: to remove everything, delete the account, then clear the device data.',
          ],
        },
        {
          title: 'Changes to this policy',
          items: [
            'If we change this policy we will update the “Last updated” date above, and for material changes we will give notice in the app or on the website before they take effect.',
          ],
        },
      ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <PageHeader title={ar ? 'سياسة الخصوصية' : 'Privacy policy'} />
        <p className="text-sm text-muted-foreground">
          {ar ? 'الحقيقة بالظبط: إيه اللي بيتخزن، فين، ومين يشوفه.' : 'Exactly what is stored, where, and who sees it.'}
        </p>
        <p className="text-xs text-muted-foreground">
          {ar ? `آخر تحديث: ${UPDATED_AR}` : `Last updated: ${UPDATED_EN}`}
          {' · '}
          {ar ? 'للتواصل: ' : 'Contact: '}
          <a href={`mailto:${CONTACT}`} className="text-accent-ink underline underline-offset-4">
            <span dir="ltr">{CONTACT}</span>
          </a>
        </p>
      </div>
      {blocks.map((block) => (
        <section key={block.title} className="rounded-2xl border border-border/70 bg-card/60 p-4">
          <h2 className="text-sm font-semibold">{block.title}</h2>
          <ul className="mt-2 list-disc space-y-1.5 pe-4 text-xs leading-6 text-muted-foreground">
            {block.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-xs leading-6 text-muted-foreground">
        {ar ? 'لحذف حسابك نهائيًا شوف ' : 'To permanently delete your account, see the '}
        <Link href="/delete-account" className="text-accent-ink underline underline-offset-4">
          {ar ? 'صفحة حذف الحساب' : 'delete-account page'}
        </Link>
        {ar ? '.' : '.'}
      </p>
    </div>
  );
}
