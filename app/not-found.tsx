import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-5xl font-semibold text-accent-ink numerals-ltr">404</p>
      <h1 className="text-title font-semibold">
        <span className="i18n-ar">الصفحة غير موجودة</span>
        <span className="i18n-en">Page not found</span>
      </h1>
      <Link href="/" className="inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
        <span className="i18n-ar">رجوع للرئيسية</span>
        <span className="i18n-en">Back home</span>
      </Link>
    </div>
  );
}
