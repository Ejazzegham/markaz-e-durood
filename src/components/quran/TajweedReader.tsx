'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { FaQuran, FaChevronLeft, FaChevronRight, FaDownload, FaCheck, FaExpand, FaCompress } from 'react-icons/fa'
import QuranBackground from '@/components/quran/QuranBackground'
import QuranTitleBar from '@/components/quran/QuranTitleBar'

const TOTAL = 559
const CACHE = 'tajweed-pages-v1'
const SHELL = 'tajweed-shell-v1'
const PARA_START = [2, 21, 39, 57, 75, 93, 111, 129, 147, 165, 183, 201, 219, 237, 255, 273, 291, 309, 327, 345, 363, 381, 399, 417, 435, 453, 471, 489, 509, 529]
const btn = 'flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gold-500/10 border border-gold-500/25 text-gray-200 text-sm hover:bg-gold-500/20 disabled:opacity-50 transition-colors'
const field = 'bg-green-850 border border-gold-500/25 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-gold-500'

export default function TajweedReader({ base }: { base: string }) {
  const [page, setPage] = useState(1)
  const [wide, setWide] = useState(false)
  const [full, setFull] = useState(false)
  const [saved, setSaved] = useState(0)
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState('')
  const [ready, setReady] = useState(false)
  const [marks, setMarks] = useState<number[]>([])
  const touch = useRef<number | null>(null)
  const src = useCallback((p: number) => `${base}/${String(p).padStart(3, '0')}.webp`, [base])

  // Two-page view: even page on the right, odd page on the left. Cover stands alone.
  const spread = wide && page > 1
  const first = spread ? page - (page % 2) : page
  const shown = spread ? [first + 1, first].filter((p) => p <= TOTAL) : [page]

  const go = useCallback((p: number) => setPage(Math.max(1, Math.min(TOTAL, Math.trunc(p) || 1))), [])
  const turn = useCallback((d: 1 | -1) => {
    if (!spread) return go(page + d)
    go(first + d * 2)
  }, [spread, page, first, go])

  useEffect(() => {
    try { go(Number(localStorage.getItem('tajweedPage')) || 1) } catch {}
    setReady(true)
    const mq = window.matchMedia('(min-width: 900px) and (orientation: landscape)')
    const update = () => setWide(mq.matches)
    update()
    mq.addEventListener('change', update)
    if ('caches' in window) caches.open(CACHE).then((c) => c.keys()).then((k) => setSaved(k.length)).catch(() => {})
    return () => mq.removeEventListener('change', update)
  }, [go])

  useEffect(() => {
    if (!ready) return
    try { localStorage.setItem('tajweedPage', String(page)) } catch {}
    for (let p = page - 2; p <= page + 3; p++) {
      if (p < 1 || p > TOTAL) continue
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.src = src(p)
    }
    setNote('')
  }, [page, ready, src])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches('input,select')) return
      if (e.key === 'ArrowLeft') turn(1)
      if (e.key === 'ArrowRight') turn(-1)
      if (e.key === 'Escape') setFull(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [turn])

  useEffect(() => {
    try { setMarks(JSON.parse(localStorage.getItem('tajweedBookmarks') || '[]')) } catch {}
  }, [])

  const toggleMark = () => {
    const next = marks.includes(page) ? marks.filter((p) => p !== page) : [...marks, page].sort((a, b) => a - b)
    setMarks(next)
    try { localStorage.setItem('tajweedBookmarks', JSON.stringify(next)) } catch {}
  }

  async function saveOffline() {
    if (!('caches' in window) || !('serviceWorker' in navigator)) return setNote('This browser cannot save for offline reading.')
    setSaving(true)
    setNote('')
    try {
      navigator.storage?.persist?.()
      // 1. Save the reader screen itself with its scripts and styles.
      const shell = await caches.open(SHELL)
      const res = await fetch('/quran/tajweed', { cache: 'reload' })
      if (!res.ok) throw new Error('shell')
      const html = await res.clone().text()
      await shell.put('/quran/tajweed', res)
      const assets = new Set<string>(html.match(/\/_next\/static\/[^"'\\\s)]+\.(?:js|css|woff2)/g) || [])
      performance.getEntriesByType('resource').forEach((r) => {
        const u = new URL(r.name)
        if (u.origin === location.origin && u.pathname.startsWith('/_next/static/')) assets.add(u.pathname)
      })
      await Promise.all(Array.from(assets).map((a) => shell.add(a).catch(() => {})))
      // 2. Save the pages, skipping those already stored.
      const cache = await caches.open(CACHE)
      const have = new Set((await cache.keys()).map((r) => r.url))
      const queue = Array.from({ length: TOTAL }, (_, i) => new URL(src(i + 1), location.href).href).filter((u) => !have.has(u))
      let done = TOTAL - queue.length
      let failed = 0
      const worker = async () => {
        while (queue.length && failed < 10) {
          const url = queue.shift()!
          try {
            const r = await fetch(url, { mode: 'cors' })
            if (!r.ok) throw new Error('page')
            await cache.put(url, r)
            setSaved(++done)
          } catch { failed++ }
        }
      }
      await Promise.all([worker(), worker(), worker(), worker()])
      setSaved(done)
      if (done < TOTAL) setNote('Some pages were not saved. Check internet and free space, then press again.')
    } catch {
      setNote('Could not save. Please check your internet and try again.')
    }
    setSaving(false)
  }

  const complete = saved >= TOTAL
  let para = PARA_START.length - 1
  while (para > 0 && PARA_START[para] > page) para--

  return (
    <QuranBackground>
      <QuranTitleBar backHref="/quran" icon={<FaQuran className="text-gold-500 text-xl" />} titleWhite="Tajwid" titleGold="Quran e Pak" subtitle="16 lines · colour coded Tajweed" />

      <div className={full ? 'fixed inset-0 z-[9999] flex flex-col bg-[#04140c] p-2' : 'flex flex-col'}>
        <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
          <select aria-label="Para" className={field} value={para} onChange={(e) => go(PARA_START[Number(e.target.value)])}>
            {PARA_START.map((_, i) => <option key={i} value={i}>Para {i + 1}</option>)}
          </select>
          <input key={page} aria-label="Page number" type="number" min={1} max={TOTAL} defaultValue={page} className={`${field} w-20`}
            onKeyDown={(e) => e.key === 'Enter' && go(Number(e.currentTarget.value))} onBlur={(e) => go(Number(e.target.value))} />
          <button className={btn} onClick={saveOffline} disabled={saving || complete}>
            {complete ? <FaCheck /> : <FaDownload />}
            {complete ? 'Offline ready' : saving ? `Saving ${Math.floor((saved / TOTAL) * 100)}%` : 'Save offline (190 MB)'}
          </button>
          <button className={btn} onClick={toggleMark} aria-pressed={marks.includes(page)}>
            {marks.includes(page) ? '★ Bookmarked' : '☆ Bookmark page'}
          </button>
          <button className={btn} onClick={() => setFull(!full)}>{full ? <FaCompress /> : <FaExpand />}{full ? 'Close' : 'Full screen'}</button>
        </div>
        {marks.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-sm text-gold-300">
            <span>My bookmarks:</span>
            {marks.map((p) => <button key={p} className={btn} onClick={() => go(p)}>Page {p}</button>)}
          </div>
        )}
        {note && <p role="alert" className="text-center text-amber-300 text-sm mb-2">{note}</p>}

        <div className={`flex justify-center items-center select-none ${full ? 'flex-1 min-h-0' : ''}`} style={{ direction: 'ltr', touchAction: 'pan-y pinch-zoom' }}
          onTouchStart={(e) => { touch.current = e.touches.length === 1 ? e.touches[0].clientX : null }}
          onTouchEnd={(e) => {
            if (touch.current === null) return
            const d = e.changedTouches[0].clientX - touch.current
            touch.current = null
            if (Math.abs(d) > 50) turn(d > 0 ? 1 : -1)
          }}>
          {ready && shown.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p} src={src(p)} crossOrigin="anonymous" alt={`Quran page ${p}`} draggable={false}
              onError={() => setNote('This page could not load. Check your internet connection.')}
              className={`bg-white object-contain shadow-2xl shadow-black/50 ${shown.length > 1 ? 'w-1/2' : 'w-full'}`}
              style={{ aspectRatio: '2 / 3', maxWidth: full ? 'calc((100dvh - 130px) * 2 / 3)' : 'calc(85vh * 2 / 3)' }} />
          ))}
        </div>

        <div className="flex items-center justify-center gap-4 mt-3">
          <button className={btn} onClick={() => turn(1)} disabled={page >= TOTAL}><FaChevronLeft /> Next</button>
          <span className="text-gold-400 text-sm tabular-nums">{page} / {TOTAL}</span>
          <button className={btn} onClick={() => turn(-1)} disabled={page <= 1}>Back <FaChevronRight /></button>
        </div>
      </div>
    </QuranBackground>
  )
}
