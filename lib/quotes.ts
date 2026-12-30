import { DAILY_MESSAGES } from '@/lib/daily-messages';

/**
 * رسالة اليوم page data (route stays /quotes so old links and the widget tap
 * keep working). The content is original motivational reminders — see
 * lib/daily-messages.ts — not hadith, so there is no grade or reference to
 * show. Sourced hadith lives in the hadith section.
 */
export type Quote = { id: number; text: string; grade: string | null; reference: string | null };

export function quotes(): Quote[] {
  return DAILY_MESSAGES.map((text, index) => ({ id: index + 1, text, grade: null, reference: null }));
}
