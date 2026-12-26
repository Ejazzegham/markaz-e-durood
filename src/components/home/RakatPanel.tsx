'use client'

import { useState } from 'react'
import { NO_FARZ_TEXT, PRAYER_NAMES, RAKAT, RAKAT_TYPES, type RakatType } from '@/lib/prayer/rakat'

const URDU: React.CSSProperties = { fontFamily: "'Sarem Urdu', 'Jameel Noori Nastaleeq', serif", lineHeight: 2.1 }

/** Sarem draws the ﷺ sign as a long phrase, so it is set in an Arabic font. */
const urduText = (text: string) =>
  text.split('ﷺ').flatMap((part, i) => (i ? [<span key={i} style={{ fontFamily: "'Traditional Arabic', 'Noto Naskh Arabic', Amiri, serif" }}>ﷺ</span>, part] : [part]))

export default function RakatPanel({ prayer }: { prayer: string }) {
  const [type, setType] = useState<RakatType | null>(null)
  const parts = RAKAT[prayer] ?? []
  const total = parts.reduce((sum, [count]) => sum + count, 0)
  const [en, ur] = PRAYER_NAMES[prayer]
  const open = type && parts.some(([, t]) => t === type) ? RAKAT_TYPES[type] : null

  return (
    <div className="mt-3 rounded border border-gold-500/40 bg-black/25 p-3" aria-live="polite">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <p className="font-bold text-[#ffe08a]">{en} Rakat</p>
        {total > 0 && <p className="text-white text-sm font-bold">Total {total} Rakat</p>}
      </div>

      {!total ? (
        <p className="text-gray-100 text-sm">{NO_FARZ_TEXT}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-1">
            {parts.map(([count, t], i) => (
              <button
                key={`${prayer}-${i}`}
                type="button"
                onClick={() => setType(t)}
                aria-pressed={type === t}
                className="flex-auto rounded px-2 py-1 text-[13px] text-white whitespace-nowrap"
                style={{ borderTop: `3px solid ${RAKAT_TYPES[t].color}`, background: `${RAKAT_TYPES[t].color}${type === t ? '55' : '26'}` }}
              >
                <b className="text-base" style={{ color: RAKAT_TYPES[t].color }}>{count}</b> {RAKAT_TYPES[t].en} ⓘ
              </button>
            ))}
          </div>

          <p lang="ur" dir="rtl" className="mt-1 text-lg text-[#fff3c4]" style={URDU}>
            {ur}:{' '}
            {parts.map(([count, t], i) => (
              <span key={i}>
                {i > 0 && '، '}
                <button type="button" onClick={() => setType(t)} className="underline underline-offset-8">
                  {count} {RAKAT_TYPES[t].ur}
                </button>
              </span>
            ))}{' '}
            (کل {total} رکعت)
          </p>

          {open ? (
            <div className="mt-2 border-s-2 ps-3" style={{ borderColor: open.color }}>
              <p className="text-sm font-bold" style={{ color: open.color }}>{open.en}</p>
              <p className="text-gray-100 text-sm">{open.defEn}</p>
              <p lang="ur" dir="rtl" className="text-lg text-white" style={URDU}>
                <b style={{ color: open.color }}>{open.ur}: </b>
                {urduText(open.defUr)}
              </p>
            </div>
          ) : (
            <p className="text-gray-300 text-xs">Tap a rakat type to read its meaning.</p>
          )}
        </>
      )}
    </div>
  )
}
