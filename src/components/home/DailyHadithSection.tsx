'use client'

import { useEffect, useRef, useState } from 'react'

type Hadith = { id: string; reference: string; grade: string; graded_by: string; arabic: string; urdu: string; english: string }

// Day of the year in Pakistan time, so everyone sees the same 3 hadith and they change at midnight PKT
function dayOfYear() {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date()).split('-').map(Number)
  return (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86400000
}

export default function DailyHadithSection() {
  const [items, setItems] = useState<Hadith[]>([])
  const [day, setDay] = useState(0)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [english, setEnglish] = useState(false)
  const touch = useRef(0)

  useEffect(() => {
    const check = () => setDay(dayOfYear())
    check()
    const t = setInterval(check, 60000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!day) return
    fetch(`/hadith/${day}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((list) => { setItems(list); setIndex(0) })
      .catch(() => {})
  }, [day])

  const go = (n: number) => setIndex((n + items.length) % items.length)

  useEffect(() => {
    if (paused || items.length < 2) return
    const t = setTimeout(() => go(index + 1), 20000)
    return () => clearTimeout(t)
  }, [index, paused, items]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!items.length) return null
  const button = 'w-10 h-10 rounded-full border border-gold-500/40 text-gold-500 hover:bg-gold-500 hover:text-black transition-colors'

  return (
    <section className="py-14 px-4" style={{ background: '#0a1a10' }} aria-label="Daily Hadith">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-gold-500 text-3xl sm:text-4xl font-bold">Today&apos;s Hadith</h2>
          <p className="font-urdu text-gray-300 text-2xl mt-2" lang="ur">آج کی احادیث</p>
        </div>

        <div
          className="grid rounded-2xl border-4 border-double border-gold-500 overflow-hidden"
          style={{ background: '#fbf7e9' }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; setPaused(true) }}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - touch.current
            if (Math.abs(dx) > 60) go(index + (dx > 0 ? 1 : -1))
          }}
        >
          {items.map((h, i) => (
            // All slides share one grid cell, so the card height never jumps
            <article
              key={h.id}
              aria-hidden={i !== index}
              className={`[grid-area:1/1] p-5 sm:p-9 text-[#0a1a10] transition-all duration-700 ${i === index ? 'opacity-100' : 'opacity-0 invisible translate-x-6'}`}
            >
              <p className="font-arabic text-center text-2xl sm:text-3xl" lang="ar" dir="rtl" style={{ lineHeight: 2.2 }}>{h.arabic}</p>
              <div className="w-24 h-px bg-gold-500 mx-auto my-5" />
              <p className="font-urdu text-center text-xl sm:text-2xl" lang="ur" dir="rtl" style={{ color: '#1a4d2e', lineHeight: 2.4 }}>{h.urdu}</p>
              {english && <p className="text-center text-sm sm:text-base mt-4" dir="ltr">{h.english}</p>}
              <p className="text-center text-sm font-semibold mt-5" style={{ color: '#1a4d2e' }}>
                {h.reference} · {h.grade} (graded by {h.graded_by})
              </p>
            </article>
          ))}
        </div>

        <div className="flex justify-center items-center gap-4 mt-6">
          <button className={button} onClick={() => go(index - 1)} aria-label="Previous hadith">‹</button>
          {items.map((h, i) => (
            <button key={h.id} onClick={() => go(i)} aria-label={`Hadith ${i + 1}`}
              className={`h-2.5 rounded-full transition-all ${i === index ? 'w-8 bg-gold-500' : 'w-2.5 bg-gold-500/30'}`} />
          ))}
          <button className={button} onClick={() => go(index + 1)} aria-label="Next hadith">›</button>
        </div>
        <div className="text-center mt-3">
          <button className="text-gray-400 text-sm underline" onClick={() => setEnglish(!english)}>
            {english ? 'Hide English' : 'Show English'}
          </button>
        </div>
      </div>
    </section>
  )
}
