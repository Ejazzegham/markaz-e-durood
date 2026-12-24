'use client'
import PageHeading from '@/components/PageHeading'

import { readerLink, styleReader } from '@/lib/readerUi'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import localFont from 'next/font/local'
import { motion, MotionConfig } from 'framer-motion'
import { FaCheck, FaCopy, FaHeadphones, FaPause, FaPlay, FaRedo } from 'react-icons/fa'
import QuranBackground, { QuranBottomOrnament } from '@/components/quran/QuranBackground'
import { DUROODS } from '@/data/duroods'
import { SITE_DUROODS } from '@/data/duroodList'
import NamesGrid from './NamesGrid'

// Applied as an inline style so the site-wide :lang(ar) rule in globals.css cannot override it.
const saleem = localFont({ src: './SaleemQuran.woff2', display: 'swap', adjustFontFallback: false })
const arabicFont = saleem.style.fontFamily

const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6 } },
}

const TRACKS = [
  { key: 'Arabic recitation', label: 'Arabic' },
  { key: 'Urdu translation', label: 'Urdu translation' },
  { key: 'English translation', label: 'English translation' },
]
const LANGS = [
  { key: 'both', label: 'Both' },
  { key: 'urdu', label: 'اردو' },
  { key: 'english', label: 'English' },
  { key: 'none', label: 'Arabic only' },
]
const SIZES = [26, 32, 38, 46, 54]

// Recordings that ship with the website. They can be saved for offline listening.
const AUDIO_CACHE = 'durood-audio-v1'
const audioPath = (id: string) => `/audio/durood/${id}.mp3`

type Recording = { durood: string; track: string; reciter: string; audioUrl: string }

const pill = (on: boolean) =>
  `whitespace-nowrap rounded px-4 py-1.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-300 ${
    on ? 'bg-gradient-to-b from-gold-400 to-gold-600 font-semibold text-green-950' : 'text-gray-300 hover:text-gold-300'
  }`

// A pill whose gold background slides to the chosen option.
function Option({ on, group, onClick, children }: { on: boolean; group: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button aria-pressed={on} onClick={onClick} className={`relative whitespace-nowrap rounded px-4 py-1.5 text-sm transition-colors ${on ? 'font-semibold text-green-950' : 'text-gray-300 hover:text-gold-300'}`}>
      {on && <motion.span layoutId={group} className="absolute inset-0 rounded-full bg-gradient-to-b from-gold-400 to-gold-600" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
      <span className="relative">{children}</span>
    </button>
  )
}

export default function DuroodResources() {
  const [id, setId] = useState(DUROODS[0].id)
  const [lang, setLang] = useState('both')
  const [size, setSize] = useState(2)
  const [copied, setCopied] = useState(false)
  const [recordings, setRecordings] = useState<Recording[]>([])
  const [track, setTrack] = useState('')
  const [playing, setPlaying] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [offline, setOffline] = useState<'no' | 'saving' | 'yes' | 'error'>('no')
  const [blobs, setBlobs] = useState<Record<string, string>>({})
  const audio = useRef<HTMLAudioElement>(null)
  const reader = useRef<HTMLElement>(null)

  const [pages, setPages] = useState<{ id: string; title: string; htmlUrl: string; pdfUrl?: string }[]>(SITE_DUROODS)
  const list = [
    ...pages.map((p) => {
      const base = DUROODS.find((d) => d.id === p.id)
      return { id: p.id, name: p.title, audioName: base?.name ?? p.title, subtitle: base?.subtitle ?? '', arabic: '', translationUr: '', translationEn: '', names: undefined, htmlUrl: p.htmlUrl, pdfUrl: p.pdfUrl ?? SITE_DUROODS.find((s) => s.id === p.id)?.pdfUrl ?? '' }
    }),
    ...DUROODS.filter((d) => d.names).map((d) => ({ ...d, audioName: d.name, htmlUrl: '', pdfUrl: '' })),
  ]
  const durood = list.find((d) => d.id === id) ?? list[0]
  const verses = durood.arabic.split('❁').map((v) => v.trim()).filter(Boolean)
  const find = (t: string): Recording | undefined =>
    t === 'Arabic recitation'
      && DUROODS.some((d) => d.id === durood.id)
      ? { durood: durood.name, track: t, reciter: 'Arabic recitation', audioUrl: blobs[durood.id] || audioPath(durood.id) }
      : recordings.find((r) => r.durood === durood.audioName && r.track === t)
  const current = find(track)

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    if (hash) setId(hash)
    fetch('/api/content/duroods')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.items && setPages(d.items))
      .catch(() => {})
    try {
      const saved = JSON.parse(localStorage.getItem('durood-reading') || '{}')
      if (LANGS.some((l) => l.key === saved.lang)) setLang(saved.lang)
      if (SIZES[saved.size]) setSize(saved.size)
    } catch {}
    fetch('/api/content/duroodAudio')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.items && setRecordings(d.items))
      .catch(() => {})
  }, [])

  // Read saved recordings into memory so they play (and seek) without internet.
  const loadSaved = async () => {
    if (!('caches' in window)) return
    const cache = await caches.open(AUDIO_CACHE)
    const found: Record<string, string> = {}
    for (const d of DUROODS) {
      const hit = await cache.match(audioPath(d.id))
      if (hit) found[d.id] = URL.createObjectURL(await hit.blob())
    }
    setBlobs(found)
    if (Object.keys(found).length === DUROODS.length) setOffline('yes')
  }
  useEffect(() => {
    loadSaved().catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const saveOffline = async () => {
    setOffline('saving')
    try {
      const shell = await caches.open('tajweed-shell-v1')
      const res = await fetch('/resources/durood', { cache: 'reload' })
      if (!res.ok) throw new Error('page')
      const html = await res.clone().text()
      await shell.put('/resources/durood', res)
      const assets = new Set<string>(html.match(/\/_next\/static\/[^"'\\\s)]+\.(?:js|css|woff2)/g) || [])
      performance.getEntriesByType('resource').forEach((r) => {
        const u = new URL(r.name)
        if (u.origin === location.origin && u.pathname.startsWith('/_next/static/')) assets.add(u.pathname)
      })
      await Promise.all(Array.from(assets).map((a) => shell.add(a).catch(() => {})))
      const cache = await caches.open(AUDIO_CACHE)
      await cache.addAll(DUROODS.map((d) => audioPath(d.id)))
      await loadSaved()
    } catch {
      setOffline('error')
    }
  }

  const save = (nextLang: string, nextSize: number) => {
    setLang(nextLang)
    setSize(nextSize)
    try {
      localStorage.setItem('durood-reading', JSON.stringify({ lang: nextLang, size: nextSize }))
    } catch {}
  }

  const select = (next: string) => {
    audio.current?.pause()
    setTrack('')
    setPlaying(false)
    setCopied(false)
    setId(next)
    window.history.replaceState(null, '', `#${next}`)
    reader.current?.scrollIntoView()
  }

  const toggle = (t: string) => {
    const el = audio.current
    const rec = find(t)
    if (!el || !rec) return
    if (t === track && !el.paused) return el.pause()
    if (t !== track) {
      el.src = rec.audioUrl
      setTrack(t)
    }
    el.play().catch(() => setPlaying(false))
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        [durood.name, verses.join('\n'), durood.translationUr, durood.translationEn].join('\n\n')
      )
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {}
  }

  return (
    <MotionConfig reducedMotion="user">
<div className="w-full max-w-5xl mx-auto px-3 pt-4"><PageHeading title="Durood Shareef" urTitle="درود شریف" urSubtitle="درود و سلام کا مجموعہ" /></div>
    <QuranBackground sticky>
      <Link href="/resources" className="mb-4 inline-flex items-center gap-2 rounded border border-gold-500/40 px-5 py-2 text-sm text-gold-300 hover:bg-gold-500/10">
        ← Back
      </Link>
      {/* Hero: same height as the Quran Pak hero */}
      <section className="relative mb-8 h-[220px] overflow-hidden rounded-3xl border border-gold-500/20 shadow-2xl shadow-black/30 sm:h-[300px] lg:h-[360px]">
        <motion.div className="absolute inset-0" initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 2.4, ease: 'easeOut' }}>
          <Image src="/madina-hero.jpg" alt="Masjid an-Nabawi and the Green Dome at dusk" fill priority sizes="(max-width: 1024px) 100vw, 1600px" className="object-cover object-right" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#030814]/95 via-[#030814]/70 to-transparent" />
        <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.18 } } }} className="relative z-10 flex h-full max-w-2xl flex-col justify-center px-6 sm:px-10 lg:px-14">
          <motion.h1 variants={rise} className="font-sans text-2xl font-bold text-white sm:text-4xl lg:text-5xl">Durood Shareef</motion.h1>
          <motion.p variants={rise} dir="rtl" lang="ar" className="my-2 text-base text-gold-300 sm:text-xl lg:text-2xl" style={{ fontFamily: arabicFont, lineHeight: 2 }}>
            إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا
          </motion.p>
          <motion.p variants={rise} className="hidden text-sm text-gray-300 sm:block">
            Allah and His angels send blessings upon the Prophet. O you who believe, send blessings upon him and greet him with peace. (33:56)
          </motion.p>
          <motion.div variants={rise} className="mt-2 flex flex-wrap gap-3 sm:mt-4">
            <button onClick={() => reader.current?.scrollIntoView()} className={pill(true)}>Start reading</button>
            <Link href="/durood-count" className={`${pill(false)} border border-gold-500/40`}>Count your Durood</Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Reading toolbar, centred */}
      <motion.div layoutRoot className="sticky top-16 z-20 rounded-2xl border border-gold-500/20 bg-green-950/95 p-2 backdrop-blur-xl">
        <motion.nav layoutScroll aria-label="Choose a Durood" className="scrollbar-hide overflow-x-auto">
          <div className="mx-auto flex w-max gap-1">
            {list.map((d) => (
              <Option key={d.id} group="durood" on={d.id === id} onClick={() => select(d.id)}>{d.name}</Option>
            ))}
          </div>
        </motion.nav>
        <div className={durood.htmlUrl ? 'hidden' : 'mt-2 border-t border-white/10 pt-2'}>
          <div className="flex flex-wrap items-center justify-center gap-1">
            {LANGS.map((l) => (
              <Option key={l.key} group="lang" on={lang === l.key} onClick={() => save(l.key, size)}>{l.label}</Option>
            ))}
            <span className="mx-2 h-5 w-px bg-white/15" />
            <button aria-label="Smaller Arabic text" disabled={size === 0} onClick={() => save(lang, size - 1)} className={`${pill(false)} disabled:opacity-30`}>A−</button>
            <button aria-label="Larger Arabic text" disabled={size === SIZES.length - 1} onClick={() => save(lang, size + 1)} className={`${pill(false)} text-lg disabled:opacity-30`}>A+</button>
          </div>
        </div>
      </motion.div>

      <article ref={reader} className={`mx-auto mt-6 scroll-mt-44 max-w-4xl`}>
        <motion.div key={id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
        <header className="mb-5 flex flex-col items-center gap-3 text-center">
          <div>
            <h2 className="font-sans text-2xl font-bold text-white sm:text-3xl">{durood.name}</h2>
            <p className="mt-1 text-sm text-gold-300">{durood.subtitle}</p>
          </div>
          <button hidden={!!durood.htmlUrl} onClick={copy} className={`${pill(false)} flex items-center gap-2 border border-gold-500/30`}>
            {copied ? <FaCheck /> : <FaCopy />} {copied ? 'Copied' : 'Copy'}
          </button>
        </header>

        {/* Recitation player */}
        <section className="mb-5 rounded-2xl border border-gold-500/20 bg-green-900/40 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <FaHeadphones className="text-gold-500" /> Listen
          </h3>
          <button onClick={saveOffline} disabled={offline === 'saving' || offline === 'yes'} className={`${pill(false)} mb-3 border border-gold-500/30 disabled:opacity-60`}>
            {offline === 'yes' ? '✓ Offline ready' : offline === 'saving' ? 'Saving…' : offline === 'error' ? 'Could not save. Try again' : 'Save all audio for offline (30 MB)'}
          </button>
          <div className="grid gap-2 sm:grid-cols-3">
            {TRACKS.map((t) => {
              const rec = find(t.key)
              const on = playing && track === t.key
              return (
                <button key={t.key} disabled={!rec} onClick={() => toggle(t.key)} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-left enabled:hover:border-gold-500/50 disabled:opacity-50">
                  <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-500 text-xs text-green-950">
                    {on && <span className="absolute inset-0 animate-ping rounded-full bg-gold-500/50 motion-reduce:hidden" />}
                    <span className="relative">{on ? <FaPause /> : <FaPlay />}</span>
                  </span>
                  <span>
                    <span className="block text-sm text-white">{t.label}</span>
                    <span className="block text-xs text-gray-400">{rec ? rec.reciter : 'Recording coming soon'}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <div className={current ? 'mt-3 flex items-center gap-2' : 'hidden'}>
            <audio ref={audio} controls preload="none" loop={repeat} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} className="h-10 w-full" />
            <button aria-pressed={repeat} aria-label="Repeat" onClick={() => setRepeat(!repeat)} className={pill(repeat)}><FaRedo /></button>
          </div>
        </section>
        {durood.htmlUrl ? (
          <>
            <iframe onLoad={(e) => styleReader(e.currentTarget)} key={durood.htmlUrl} src={durood.htmlUrl} title={durood.name} className="h-[80vh] w-full rounded-2xl border border-gold-500/30" />
            <div className="mt-3 flex justify-center gap-2">
              <a href={readerLink(durood.htmlUrl)} className="block w-fit rounded border border-gold-500/40 px-5 py-2 text-sm text-gold-300">Read</a>
              {durood.pdfUrl && <a href={durood.pdfUrl} download className="block w-fit rounded border border-gold-500/40 px-5 py-2 text-sm text-gold-300">Download PDF</a>}
            </div>
          </>
        ) : durood.names ? (
          <NamesGrid names={durood.names} bismillah={verses[0]} urdu={lang === 'both' || lang === 'urdu'} size={SIZES[size]} font={arabicFont} />
        ) : (
        <div dir="rtl" lang="ar" className="rounded-3xl border-2 border-gold-500/50 bg-[#fbf8ee] px-5 py-8 text-center sm:px-10">
          {verses.map((v, i) => (
            <motion.p key={i} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="border-b border-gold-500/25 py-3 text-green-950 last:border-0" style={{ fontFamily: arabicFont, fontSize: SIZES[size], lineHeight: 2.3 }}>{v}</motion.p>
          ))}
        </div>
        )}

        {/* Translations */}
        {!durood.names && !durood.htmlUrl && (lang === 'both' || lang === 'urdu') && (
          <section dir="rtl" lang="ur" className="mt-5 rounded-2xl border border-gold-500/20 bg-green-900/40 p-6">
            <h3 className="mb-3 font-urdu text-lg text-gold-400">اردو ترجمہ</h3>
            <p className="whitespace-pre-line text-justify font-urdu text-xl !leading-[2.4] text-gray-100">{durood.translationUr}</p>
          </section>
        )}
        {durood.translationEn && (lang === 'both' || lang === 'english') && (
          <section className="mt-5 rounded-2xl border border-gold-500/20 bg-green-900/40 p-6">
            <h3 className="mb-3 text-sm font-semibold text-gold-400">English translation</h3>
            <p className="whitespace-pre-line leading-8 text-gray-200">{durood.translationEn}</p>
          </section>
        )}
        </motion.div>
      </article>

      <QuranBottomOrnament />
    </QuranBackground>
    </MotionConfig>
  )
}
