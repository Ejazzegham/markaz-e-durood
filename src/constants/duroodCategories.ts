// Fixed list of Durood/Dhikr categories offered in the submission dropdown.
// Keeping this as a single shared source means the Submit Durood page, the
// Durood Count page's quick-submit widget, and the category cards shown on
// the Durood Count page can never drift out of sync with each other.
export const DUROOD_CATEGORIES = [
  'Surah Yaseen',
  'Surah Rehman',
  'Surah Mulk',
  'Surah Muzammil',
  'Complete Quran',
  'Durood e Taj',
  'Durood',
  'Kalma Sharif',
  'Ayat ul Kursi',
  'Istighfar',
] as const

export type DuroodCategory = (typeof DUROOD_CATEGORIES)[number]

// Sentinel shown as the last dropdown option — picking it reveals a free-text
// field so a visitor can name any Surah/Durood not covered by the fixed list
// above, without us having to guess every possible name in advance.
export const DUROOD_CATEGORY_OTHER = 'Other' as const

// Maps what someone typed under "Other" onto a built-in category when it is
// just a different spelling/case of one (e.g. "durood" -> "Durood"), so the
// same thing is never counted twice. Anything else is a custom category and
// is returned trimmed, as typed.
export function canonicalDuroodCategory(name: string): string {
  const t = (name || '').trim()
  return DUROOD_CATEGORIES.find((c) => c.toLowerCase() === t.toLowerCase()) ?? t
}

export function isBuiltInDuroodCategory(name: string): boolean {
  return (DUROOD_CATEGORIES as readonly string[]).includes(name)
}
