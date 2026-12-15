// Daily Durood reminder (website). Everything is kept in this browser's
// localStorage — no account or server needed.
//
//  - Default: ON, 1 reminder per day (after 9:00 AM).
//  - The visitor can pick 1–4 reminders a day, or turn reminders off.
//  - Once Durood is sent today, today's remaining reminders stop.
//  - Closing a pop-up (✕) hides it until the next reminder time.

export const MAX_PER_DAY = 4
export const DEFAULT_PER_DAY = 1

// Reminder times (hour, minute) for each "times per day" choice.
const SLOTS: Record<number, [number, number][]> = {
  1: [[9, 0]],
  2: [[9, 0], [20, 0]],
  3: [[9, 0], [14, 0], [20, 0]],
  4: [[8, 0], [12, 0], [16, 0], [20, 0]],
}

export interface ReminderSettings {
  enabled: boolean
  perDay: number
}

const SETTINGS_KEY = 'markaz-durood-reminder-settings'
const RECITED_KEY = 'markaz-durood-reminder-recited' // 'YYYY-MM-DD'
const SEEN_KEY = 'markaz-durood-reminder-seen' // { date, slots: number[] }
const CARD_KEY = 'markaz-durood-reminder-card-hidden' // 'YYYY-MM-DD'
export const REMINDER_EVENT = 'durood-reminder-change'

const isBrowser = () => typeof window !== 'undefined'

export function todayKey(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function read<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown) {
  if (!isBrowser()) return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full / private mode: the reminder just won't remember
  }
  window.dispatchEvent(new Event(REMINDER_EVENT))
}

export function loadSettings(): ReminderSettings {
  const s = read<Partial<ReminderSettings>>(SETTINGS_KEY, {})
  const perDay = Math.min(MAX_PER_DAY, Math.max(1, Math.round(Number(s.perDay) || DEFAULT_PER_DAY)))
  return { enabled: s.enabled !== false, perDay }
}
export function saveSettings(next: ReminderSettings) {
  write(SETTINGS_KEY, next)
}

export function slotTimes(perDay: number): [number, number][] {
  return SLOTS[perDay] ?? SLOTS[DEFAULT_PER_DAY]
}

export function formatTime([h, m]: [number, number]) {
  const ap = h >= 12 ? 'PM' : 'AM'
  const hh = h % 12 === 0 ? 12 : h % 12
  return `${hh}:${String(m).padStart(2, '0')} ${ap}`
}

export function slotName([h]: [number, number]) {
  return h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'
}

/** How many of today's reminder times have already passed (0..perDay). */
export function slotsPassed(perDay: number, now = new Date()) {
  const mins = now.getHours() * 60 + now.getMinutes()
  return slotTimes(perDay).filter(([h, m]) => h * 60 + m <= mins).length
}

export function hasRecitedToday() {
  return read<string>(RECITED_KEY, '') === todayKey()
}
export function markRecitedToday() {
  write(RECITED_KEY, todayKey())
}

export function isCardHiddenToday() {
  return read<string>(CARD_KEY, '') === todayKey()
}
export function setCardHiddenToday(hidden: boolean) {
  write(CARD_KEY, hidden ? todayKey() : '')
}

function seenToday(): number[] {
  const s = read<{ date: string; slots: number[] }>(SEEN_KEY, { date: '', slots: [] })
  return s.date === todayKey() ? s.slots : []
}

/**
 * The reminder pop-up to show right now, or null. Returns the 1-based
 * number of the reminder time (1 = first of the day). Each time shows once.
 */
export function duePopupSlot(now = new Date()): number | null {
  const s = loadSettings()
  if (!s.enabled || hasRecitedToday()) return null
  const passed = slotsPassed(s.perDay, now)
  if (passed === 0) return null
  return seenToday().includes(passed) ? null : passed
}
export function markPopupSeen(slot: number) {
  const seen = seenToday()
  if (!seen.includes(slot)) write(SEEN_KEY, { date: todayKey(), slots: [...seen, slot] })
}
