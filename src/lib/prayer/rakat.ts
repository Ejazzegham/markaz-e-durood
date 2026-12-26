// Rakat of each prayer according to the Hanafi school.
export type RakatType = 'farz' | 'muakkadah' | 'ghair' | 'nafl' | 'witr'

export const RAKAT: Record<string, [number, RakatType][]> = {
  fajr: [[2, 'muakkadah'], [2, 'farz']],
  sunrise: [],
  dhuhr: [[4, 'muakkadah'], [4, 'farz'], [2, 'muakkadah'], [2, 'nafl']],
  jumuah: [[4, 'muakkadah'], [2, 'farz'], [4, 'muakkadah'], [2, 'muakkadah'], [2, 'nafl']],
  asr: [[4, 'ghair'], [4, 'farz']],
  maghrib: [[3, 'farz'], [2, 'muakkadah'], [2, 'nafl']],
  isha: [[4, 'ghair'], [4, 'farz'], [2, 'muakkadah'], [2, 'nafl'], [3, 'witr'], [2, 'nafl']],
}

export const PRAYER_NAMES: Record<string, [string, string]> = {
  fajr: ['Fajr', 'فجر'],
  sunrise: ['Sunrise', 'طلوعِ آفتاب'],
  dhuhr: ['Dhuhr', 'ظہر'],
  jumuah: ["Jumu'ah", 'جمعہ'],
  asr: ['Asr', 'عصر'],
  maghrib: ['Maghrib', 'مغرب'],
  isha: ['Isha', 'عشاء'],
}

export const RAKAT_TYPES: Record<RakatType, { en: string; ur: string; color: string; defEn: string; defUr: string }> = {
  farz: {
    en: 'Farz', ur: 'فرض', color: '#ffd966',
    defEn: 'Obligatory prayer. Missing it without a valid excuse is a major sin, and a missed one must be made up (qaza).',
    defUr: 'وہ نماز جو لازم ہے۔ بلا عذر چھوڑنا سخت گناہ ہے اور چھوٹ جائے تو قضا پڑھنا ضروری ہے۔',
  },
  muakkadah: {
    en: 'Sunnat-e-Muakkadah', ur: 'سنت مؤکدہ', color: '#5ee0b0',
    defEn: 'Emphasised Sunnah. The Prophet ﷺ prayed it regularly. Making a habit of leaving it is sinful.',
    defUr: 'وہ سنت جسے نبی کریم ﷺ نے پابندی سے ادا فرمایا۔ اسے چھوڑنے کی عادت بنانا گناہ ہے۔',
  },
  ghair: {
    en: 'Sunnat-e-Ghair Muakkadah', ur: 'سنت غیر مؤکدہ', color: '#8fcaff',
    defEn: 'Non-emphasised Sunnah. The Prophet ﷺ prayed it at times and left it at times. It earns reward, and leaving it is not a sin.',
    defUr: 'وہ سنت جسے نبی کریم ﷺ نے کبھی ادا فرمایا اور کبھی چھوڑا۔ پڑھنے پر ثواب ہے، چھوڑنے پر گناہ نہیں۔',
  },
  nafl: {
    en: 'Nawafil', ur: 'نفل', color: '#c9b2ff',
    defEn: 'Voluntary prayer offered for extra reward. Leaving it is not a sin.',
    defUr: 'اضافی نماز جو مزید ثواب کے لیے پڑھی جاتی ہے۔ چھوڑنے پر گناہ نہیں۔',
  },
  witr: {
    en: 'Witr Wajib', ur: 'وتر واجب', color: '#ff9db4',
    defEn: 'Witr is Wajib (necessary) in the Hanafi school. It is three rakats after Isha, and a missed Witr must be made up.',
    defUr: 'حنفی مسلک میں وتر واجب ہیں۔ عشاء کے بعد تین رکعت پڑھی جاتی ہیں اور چھوٹ جائیں تو قضا لازم ہے۔',
  },
}

export const NO_FARZ_TEXT = 'No Farz prayer at sunrise. Ishraq and Chasht Nawafil can be prayed after the sun has fully risen.'
