import Link from 'next/link';
import { AudioLines, BellPlus, Bookmark, BookMarked, BookOpen, Brain, CalendarDays, CircleDot, Clock, Compass, GraduationCap, HandHeart, LayoutGrid, MessageCircleHeart, Radio, Repeat, ScrollText, Search, Shield, ShieldCheck, Sparkles, User, Video, type LucideIcon } from 'lucide-react';

export type SectionCard = { href: string; ar: string; en: string; icon: LucideIcon };

export const SECTIONS: SectionCard[] = [
  { href: '/quran', ar: 'المصحف', en: 'Quran', icon: BookOpen },
  { href: '/mujawwad', ar: 'المصحف المجود', en: 'Mujawwad', icon: AudioLines },
  { href: '/tajweed', ar: 'تعليم التجويد', en: 'Tajweed', icon: GraduationCap },
  { href: '/memorization', ar: 'الحفظ والمراجعة', en: 'Memorization', icon: Brain },
  { href: '/lessons', ar: 'دروس أمجد سمير', en: 'Amjad Samir', icon: Video },
  { href: '/azkar', ar: 'الأذكار', en: 'Azkar', icon: Sparkles },
  { href: '/tasbih', ar: 'المسبحة', en: 'Tasbih', icon: CircleDot },
  { href: '/qibla', ar: 'اتجاه القبلة', en: 'Qibla', icon: Compass },
  { href: '/duas', ar: 'الأدعية', en: 'Duas', icon: HandHeart },
  { href: '/hadiths', ar: 'الأحاديث', en: 'Hadith', icon: BookMarked },
  { href: '/calendar', ar: 'التقويم الهجري', en: 'Hijri calendar', icon: CalendarDays },
  { href: '/prayer-times', ar: 'الأذان والمواقيت', en: 'Adhan & times', icon: Clock },
  { href: '/ruqyah', ar: 'الرقية الشرعية', en: 'Ruqyah', icon: Shield },
  { href: '/bookmarks', ar: 'العلامات', en: 'Bookmarks', icon: Bookmark },
  { href: '/khatma', ar: 'الختمة', en: 'Khatma', icon: Repeat },
  { href: '/widget', ar: 'الويدجت', en: 'Widget', icon: LayoutGrid },
  { href: '/reminders', ar: 'إضافة تذكير', en: 'Add reminder', icon: BellPlus },
  { href: '/radio', ar: 'راديو القرآن', en: 'Quran radio', icon: Radio },
  { href: '/quran/search', ar: 'بحث في القرآن', en: 'Search', icon: Search },
  { href: '/seerah', ar: 'السيرة', en: 'Seerah', icon: ScrollText },
  { href: '/quotes', ar: 'رسالة اليوم', en: 'Daily Message', icon: MessageCircleHeart },
  { href: '/account', ar: 'حسابي', en: 'Account', icon: User },
  { href: '/licenses', ar: 'المصادر', en: 'Sources', icon: ShieldCheck },
];

const TONES = [
  'bg-primary/12 text-primary',
  'bg-accent/16 text-accent-ink',
  'bg-teal-600/12 text-teal-700 dark:text-teal-300',
  'bg-lime-700/12 text-lime-800 dark:text-lime-300',
];

export function SectionGrid({ cards, ar }: { cards: SectionCard[]; ar: boolean }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {cards.map(({ href, ar: labelAr, en, icon: Icon }, index) => (
        <Link
          key={`${href}-${labelAr}`}
          href={href}
          className="flex flex-col items-center gap-2 rounded-3xl border border-border bg-card px-1 py-3.5 text-center shadow-soft transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/35 active:scale-95"
        >
          <span className={`grid size-11 place-items-center rounded-2xl ${TONES[index % TONES.length]}`}>
            <Icon className="size-5" />
          </span>
          <span className="text-xs font-medium leading-tight">{ar ? labelAr : en}</span>
        </Link>
      ))}
    </div>
  );
}
