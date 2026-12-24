'use client'

import { useEffect, useState } from 'react'
import { FaCalendarAlt, FaMoon, FaLeaf, FaClock } from 'react-icons/fa'
import { gregorianToHijri } from '@/lib/calendar/hijri'
import { gregorianToBikrami } from '@/lib/calendar/bikrami'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const GREGORIAN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

interface CalendarCardProps {
  icon: React.ReactNode
  label: string
  day: number | string
  monthYear: string
  subtitle?: string
  footer?: React.ReactNode
  tone: string
  delay?: number
}

function CalendarCard({ icon, label, day, monthYear, subtitle, footer, tone, delay = 0 }: CalendarCardProps) {
  return (
    <div
      className={`au-date flex-1 min-w-0 rounded-2xl border bg-gradient-to-br p-4 shadow-lg ${tone}`}
      style={{ animationDelay: `${delay}s, ${1.5 + delay}s` }}
    >
      <div className="flex items-center gap-2.5 mb-2">
        <div className="p-2 rounded-lg bg-gold-500/10 border border-gold-500/20 text-gold-500 text-sm shrink-0">
          {icon}
        </div>
        <p className="text-gray-300 text-xs sm:text-sm font-semibold uppercase tracking-wider truncate">{label}</p>
      </div>

      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="au-day text-white text-4xl font-bold tabular-nums leading-none">{day}</span>
      </div>
      <p className="text-[#fff3bd] text-sm font-semibold mt-1">{monthYear}</p>
      {subtitle && <p className={`text-white/70 text-xs mt-0.5 truncate ${/[\u0600-\u06FF]/.test(subtitle) ? 'font-arabic text-sm' : ''}`} lang={/[\u0600-\u06FF]/.test(subtitle) ? 'ar' : undefined}>{subtitle}</p>}

      {footer && <div className="mt-2 pt-2 border-t border-white/15">{footer}</div>}
    </div>
  )
}

// Three calendars, side by side — Gregorian (with a live clock), Hijri
// (Umm al-Qura) and the Punjabi Desi/Bikrami solar calendar. Refreshes
// every second so the clock and any midnight date roll-over stay live
// without a page reload.
export default function DateCalendarsSection() {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Avoid a server/client markup mismatch — render nothing until mounted,
  // then the cards appear together with today's real date and a ticking clock.
  if (!now) {
    return <div className="h-[200px] sm:h-[188px]" aria-hidden="true" />
  }

  const hijri = gregorianToHijri(now)
  const bikrami = gregorianToBikrami(now)
  const weekday = WEEKDAYS[now.getDay()]
  const clockLabel = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <CalendarCard
        icon={<FaCalendarAlt />}
        label="English"
        tone="from-[#1d4ed8] to-[#0b1f55] border-[#7dd3fc]"
        day={now.getDate()}
        monthYear={`${GREGORIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`}
        subtitle={weekday}
        footer={
          <div className="flex items-center gap-2 text-gold-400 text-sm tabular-nums tabular-nums">
            <FaClock className="text-xs" />
            {clockLabel}
          </div>
        }
      />
      <CalendarCard
        icon={<FaMoon />}
        label="Islamic — Hijri"
        tone="from-[#059669] to-[#043b2c] border-[#6ee7b7]"
        delay={0.2}
        day={hijri.day}
        monthYear={`${hijri.monthName} ${hijri.year} AH`}
        subtitle={hijri.monthNameArabic}
        footer={<p className="text-white/70 text-[11px]">Umm al-Qura calculation — may vary ±1 day by moon sighting</p>}
      />
      <CalendarCard
        icon={<FaLeaf />}
        label="Punjabi — Bikrami"
        tone="from-[#c2410c] to-[#4a1508] border-[#fdba74]"
        delay={0.4}
        day={bikrami.day}
        monthYear={`${bikrami.monthName} ${bikrami.year} Bk`}
        subtitle={bikrami.monthNameGurmukhi}
        footer={<p className="text-white/70 text-[11px]">Desi solar calendar — Chet 1 (New Year) falls on 14 March</p>}
      />
    </div>
  )
}
