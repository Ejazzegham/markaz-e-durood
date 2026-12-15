'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import {
  MAX_PER_DAY,
  REMINDER_EVENT,
  duePopupSlot,
  formatTime,
  hasRecitedToday,
  isCardHiddenToday,
  loadSettings,
  markPopupSeen,
  markRecitedToday,
  saveSettings,
  setCardHiddenToday,
  slotName,
  slotTimes,
  slotsPassed,
  type ReminderSettings,
} from '@/lib/durood/reminder'

// Shared state: reads localStorage and refreshes when anything changes
// (this tab, another tab, or the clock moving past a reminder time).
function useReminder() {
  const [, force] = useState(0)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setReady(true)
    const bump = () => force((n) => n + 1)
    window.addEventListener(REMINDER_EVENT, bump)
    window.addEventListener('storage', bump)
    const timer = setInterval(bump, 30000)
    return () => {
      window.removeEventListener(REMINDER_EVENT, bump)
      window.removeEventListener('storage', bump)
      clearInterval(timer)
    }
  }, [])
  if (!ready) return null
  const settings = loadSettings()
  return { settings, recited: hasRecitedToday(), passed: slotsPassed(settings.perDay) }
}

const EN = 'Have you recited Durood Sharif today?'
const UR = 'کیا آپ نے آج درود شریف پڑھا ہے؟'
const EN_DONE = 'JazakAllah! Durood recited today'
const UR_DONE = 'جزاک اللہ! آج کا درود شریف ادا ہو گیا'

function Dots({ perDay, passed, done }: { perDay: number; passed: number; done: boolean }) {
  return (
    <div className="dr-dots">
      {Array.from({ length: perDay }, (_, i) => (
        <i key={i} className={done || i < passed ? 'f' : ''} />
      ))}
      <span>Today’s reminders · آج کی یاددہانی</span>
    </div>
  )
}

/** ⚙ panel: on/off + how many times a day. */
function SettingsPanel({ settings, onClose }: { settings: ReminderSettings; onClose: () => void }) {
  const set = (patch: Partial<ReminderSettings>) => saveSettings({ ...settings, ...patch })
  return (
    <div className="dr-settings">
      <div className="dr-set-head">
        <div>
          <b>Durood Reminder</b>
          <span className="dr-ur">درود شریف کی یاددہانی</span>
        </div>
        <button type="button" className="dr-x" aria-label="Close settings" onClick={onClose}>✕</button>
      </div>
      <label className="dr-row">
        <div>
          Remind me
          <span className="dr-ur">مجھے یاد دلائیں</span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          className={`dr-sw ${settings.enabled ? 'on' : ''}`}
          onClick={() => set({ enabled: !settings.enabled })}
        />
      </label>
      <div className={settings.enabled ? '' : 'dr-dim'}>
        <div className="dr-row dr-col">
          <div>
            Times per day
            <span className="dr-ur">دن میں کتنی بار</span>
          </div>
          <div className="dr-pick" role="group" aria-label="Times per day">
            {Array.from({ length: MAX_PER_DAY }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                disabled={!settings.enabled}
                className={settings.perDay === n ? 'on' : ''}
                onClick={() => set({ perDay: n })}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="dr-times">
          {slotTimes(settings.perDay).map((t, i) => (
            <span key={i}>{formatTime(t)}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Home page card. Stays on the page; ✕ hides it until tomorrow. */
export function DuroodReminderCard({ full = false }: { full?: boolean }) {
  const wrapClass = full ? 'dr-wrap dr-full' : 'dr-wrap'
  const r = useReminder()
  const [open, setOpen] = useState(false)
  if (!r) return null
  const { settings, recited, passed } = r

  // Reminders are off: a slim row so the person can switch them back on.
  if (!settings.enabled) {
    return (
      <div className={wrapClass}>
        <div className="dr-off">
          <span>Durood reminders are off · درود کی یاددہانی بند ہے</span>
          <button type="button" onClick={() => saveSettings({ ...settings, enabled: true })}>Turn on · آن کریں</button>
        </div>
      </div>
    )
  }
  if (isCardHiddenToday() && !open) {
    return (
      <div className={wrapClass}>
        <div className="dr-off">
          <span>Durood reminder hidden for today · آج کے لیے چھپایا گیا</span>
          <button type="button" onClick={() => setCardHiddenToday(false)}>Show · دکھائیں</button>
        </div>
      </div>
    )
  }

  const t = slotTimes(settings.perDay)[Math.max(0, Math.min(passed, settings.perDay) - 1)]
  return (
    <div className={wrapClass}>
      <div className={`dr-card dr-wide ${recited ? 'done' : ''}`}>
        <div className="dr-sal">ﷺ</div>
        <div className="dr-main">
          <span className="dr-chip">{passed > 0 ? `${slotName(t)} · ${formatTime(t)}` : 'Daily reminder'}</span>
          <div className="dr-en">{recited ? EN_DONE : EN}</div>
          <div className="dr-ur-big">{recited ? UR_DONE : UR}</div>
        </div>
        <div className="dr-side">
          {recited ? (
            <div className="dr-tick">✓</div>
          ) : (
            <div className="dr-btns">
              <Link href="/durood-count" className="dr-btn g"><b>Recite now</b><s>ابھی درود پڑھیں</s></Link>
              <button type="button" className="dr-btn o" onClick={markRecitedToday}><b>Already recited</b><s>پڑھ چکا ہوں</s></button>
            </div>
          )}
          <Dots perDay={settings.perDay} passed={passed} done={recited} />
        </div>
        <div className="dr-tools">
          <button type="button" aria-label="Reminder settings" title="Reminder settings" onClick={() => setOpen((v) => !v)}>⚙</button>
          <button type="button" aria-label="Hide for today" title="Hide for today" onClick={() => setCardHiddenToday(true)}>✕</button>
        </div>
        {open && <SettingsPanel settings={settings} onClose={() => setOpen(false)} />}
      </div>
    </div>
  )
}

/** Pop-up shown on every page at each reminder time. */
export default function DuroodReminderPopup() {
  const r = useReminder()
  const [slot, setSlot] = useState<number | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!r) return
    // No pop-up on the home page (the card is already there) or on the pages made for reciting.
    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    const onRecitePage = path === '/' || path === '/durood-count' || path === '/account/submit-durood'
    if (slot === null && !onRecitePage) setSlot(duePopupSlot())
  }, [r, slot])

  const close = useCallback(() => {
    if (slot !== null) markPopupSeen(slot)
    setSlot(null)
    setOpen(false)
  }, [slot])

  if (!r || slot === null) return null
  const { settings, passed } = r
  if (!settings.enabled || hasRecitedToday()) return null
  const t = slotTimes(settings.perDay)[Math.min(slot, settings.perDay) - 1]

  return (
    <div className="dr-toast" role="dialog" aria-label="Durood reminder">
      <div className="dr-card">
        <div className="dr-ph">
          <span className="dr-chip">{slotName(t)} · {formatTime(t)}</span>
          <span className="dr-sal sm">ﷺ</span>
        </div>
        <div className="dr-tools abs">
          <button type="button" aria-label="Reminder settings" title="Reminder settings" onClick={() => setOpen((v) => !v)}>⚙</button>
          <button type="button" aria-label="Close" title="Close" onClick={close}>✕</button>
        </div>
        <div className="dr-en sm">{EN}</div>
        <div className="dr-orn"><span>◆</span></div>
        <div className="dr-ur-big sm">{UR}</div>
        <div className="dr-btns">
          <Link href="/durood-count" onClick={close} className="dr-btn g"><b>Recite now</b><s>ابھی درود پڑھیں</s></Link>
          <button type="button" className="dr-btn o" onClick={() => { markRecitedToday(); close() }}><b>Already recited</b><s>پڑھ چکا ہوں</s></button>
        </div>
        <Dots perDay={settings.perDay} passed={passed} done={false} />
        {open && <SettingsPanel settings={settings} onClose={() => setOpen(false)} />}
      </div>
    </div>
  )
}
