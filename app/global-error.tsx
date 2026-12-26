'use client';

/** Last-resort error screen, rendered outside the root layout: keep the dark
 * default and the stored choice instead of Next's white default page. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl" className="dark" style={{ colorScheme: 'dark' }} suppressHydrationWarning>
      <body style={{ margin: 0, background: '#1c140f', color: '#f5efe4', fontFamily: 'system-ui, sans-serif' }}>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('naja-theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';document.body.style.background='#faf6ee';document.body.style.color='#2b2118';}}catch(e){}`,
          }}
        />
        <main style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '64px 16px', textAlign: 'center' }}>
          <h1 style={{ fontSize: 24, margin: 0 }}>حدث خطأ</h1>
          <p style={{ margin: 0, opacity: 0.8 }}>تعذّر تحميل التطبيق. بياناتك محفوظة، جرّب مرة أخرى.</p>
          <button
            type="button"
            onClick={reset}
            style={{ border: 0, borderRadius: 999, padding: '10px 20px', background: '#2e7d5b', color: '#fff', fontSize: 14 }}
          >
            حاول مرة أخرى
          </button>
        </main>
      </body>
    </html>
  );
}
