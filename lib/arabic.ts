/**
 * Arabic normalisation for search — the exact mapping of `public.normalize_arabic`
 * in supabase/migrations/0001_extensions_enums_helpers.sql:
 *
 *   translate(translate(t, 'ًٌٍَُِّْٰٕٓٔـ', ''), 'أإآٱىةؤئ', 'اااايهوء')
 *
 * The two tables are kept in the same order here, so a term normalised in the
 * app matches text normalised in the database. Changing one without the other
 * makes search quietly miss verses, which is why scripts/test-arabic.mjs checks
 * both directions.
 */
const DIACRITICS = ['\u064B', '\u064C', '\u064D', '\u064E', '\u064F', '\u0650', '\u0651', '\u0652', '\u0653', '\u0654', '\u0655', '\u0670', '\u0640'];
const LETTER_MAP: Record<string, string> = {
  '\u0623': '\u0627', // أ → ا
  '\u0625': '\u0627', // إ → ا
  '\u0622': '\u0627', // آ → ا
  '\u0671': '\u0627', // ٱ → ا
  '\u0649': '\u064A', // ى → ي
  '\u0629': '\u0647', // ة → ه
  '\u0624': '\u0648', // ؤ → و
  '\u0626': '\u0621', // ئ → ء
};

export function normalizeArabic(text: string): string {
  let out = '';
  for (const char of text ?? '') {
    if (DIACRITICS.includes(char)) continue;
    out += LETTER_MAP[char] ?? char;
  }
  return out;
}
