'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FaCheck, FaCopy, FaHeadphones, FaPause, FaPlay, FaRedo } from 'react-icons/fa'
import QuranBackground, { QuranBottomOrnament } from '@/components/quran/QuranBackground'
import { DUROODS } from '@/data/duroods'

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

type Recording = { durood: string; track: string; reciter: string; audioUrl: string }

const pill = (on: boolean) =>
  `whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-300 ${
    on ? 'bg-gradient-to-b from-gold-400 to-gold-600 font-semibold text-green-950' : 'text-gray-300 hover:text-gold-300'
  }`

export default function DuroodResources() {
  const [id, setId] = useState(DUROODS[0].id)
  const [lang, setLang] = useState('both')
  const [size, setSize] = useState(2)
  const [copied, setCopied] = useState(false)
  const [recordings, setRecordings] = useState<Recording[]>([])
  const [track, setTrack] = useState('')
  const [playing, setPlaying] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const audio = useRef<HTMLAudioElement>(null)
  const reader = useRef<HTMLElement>(null)

  const durood = DUROODS.find((d) => d.id === id) ?? DUROODS[0]
  const verses = durood.arabic.split('❁').map((v) => v.trim()).filter(Boolean)
  const find = (t: string) => recordings.find((r) => r.durood === durood.name && r.track === t)
  const current = find(track)

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    if (DUROODS.some((d) => d.id === hash)) setId(hash)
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
    <QuranBackground sticky>
      {/* Hero */}
      <section className="relative mb-6 overflow-hidden rounded-3xl border border-gold-500/25 bg-[#030814] shadow-2xl shadow-black/40">
        <div className="relative h-56 sm:h-72 lg:absolute lg:inset-0 lg:h-full">
          <Image src="/madina-hero.jpg" alt="Masjid an-Nabawi and the Green Dome at dusk" fill priority sizes="100vw" className="object-cover object-right" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030814] to-transparent lg:hidden" />
        </div>
        <div className="relative px-6 pb-8 sm:px-10 lg:flex lg:min-h-[480px] lg:w-[54%] lg:flex-col lg:justify-center lg:py-10">
          <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">Durood Shareef</h1>
          <p dir="rtl" lang="ar" className="my-5 font-saleem text-2xl !leading-[2.3] text-gold-300 sm:text-3xl">
            إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا
          </p>
          <p className="text-sm leading-relaxed text-gray-300 sm:text-base">
            Allah and His angels send blessings upon the Prophet. O you who believe, send blessings upon him and greet him with peace. (Surah Al-Ahzab 33:56)
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => reader.current?.scrollIntoView()} className={pill(true)}>Start reading</button>
            <Link href="/durood-count" className={`${pill(false)} border border-gold-500/40`}>Count your Durood</Link>
          </div>
        </div>
      </section>

      {/* Reading toolbar */}
      <div className="sticky top-16 z-20 rounded-2xl border border-gold-500/20 bg-green-950/95 p-2 backdrop-blur-xl">
        <nav aria-label="Choose a Durood" className="flex gap-1 overflow-x-auto">
          {DUROODS.map((d) => (
            <button key={d.id} aria-pressed={d.id === id} onClick={() => select(d.id)} className={pill(d.id === id)}>{d.name}</button>
          ))}
        </nav>
        <div className="mt-2 flex items-center gap-2 overflow-x-auto border-t border-white/10 pt-2">
          {LANGS.map((l) => (
            <button key={l.key} aria-pressed={lang === l.key} onClick={() => save(l.key, size)} className={pill(lang === l.key)}>{l.label}</button>
          ))}
          <span className="ml-auto" />
          <button aria-label="Smaller Arabic text" disabled={size === 0} onClick={() => save(lang, size - 1)} className={`${pill(false)} disabled:opacity-30`}>A−</button>
          <button aria-label="Larger Arabic text" disabled={size === SIZES.length - 1} onClick={() => save(lang, size + 1)} className={`${pill(false)} text-lg disabled:opacity-30`}>A+</button>
        </div>
      </div>

      <article ref={reader} className="mx-auto mt-6 max-w-4xl scroll-mt-44">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">{durood.name}</h2>
            <p className="mt-1 text-sm text-gold-300">{durood.subtitle}</p>
          </div>
          <button onClick={copy} className={`${pill(false)} flex items-center gap-2 border border-gold-500/30`}>
            {copied ? <FaCheck /> : <FaCopy />} {copied ? 'Copied' : 'Copy'}
          </button>
        </header>

        {/* Recitation player */}
        <section className="mb-5 rounded-2xl border border-gold-500/20 bg-green-900/40 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <FaHeadphones className="text-gold-500" /> Listen
          </h3>
          <div className="grid gap-2 sm:grid-cols-3">
            {TRACKS.map((t) => {
              const rec = find(t.key)
              const on = playing && track === t.key
              return (
                <button key={t.key} disabled={!rec} onClick={() => toggle(t.key)} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-left enabled:hover:border-gold-500/50 disabled:opacity-50">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-500 text-xs text-green-950">{on ? <FaPause /> : <FaPlay />}</span>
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

        {/* Arabic */}
        <div dir="rtl" lang="ar" className="rounded-3xl border-2 border-gold-500/50 bg-[#fbf8ee] px-5 py-8 text-center sm:px-10">
          {verses.map((v, i) => (
            <p key={i} className="border-b border-gold-500/25 py-3 font-saleem text-green-950 last:border-0" style={{ fontSize: SIZES[size], lineHeight: 2.3 }}>{v}</p>
          ))}
        </div>

        {/* Translations */}
        {(lang === 'both' || lang === 'urdu') && (
          <section dir="rtl" lang="ur" className="mt-5 rounded-2xl border border-gold-500/20 bg-green-900/40 p-6">
            <h3 className="mb-3 font-urdu text-lg text-gold-400">اردو ترجمہ</h3>
            <p className="whitespace-pre-line text-justify font-urdu text-xl !leading-[2.4] text-gray-100">{durood.translationUr}</p>
          </section>
        )}
        {(lang === 'both' || lang === 'english') && (
          <section className="mt-5 rounded-2xl border border-gold-500/20 bg-green-900/40 p-6">
            <h3 className="mb-3 text-sm font-semibold text-gold-400">English translation</h3>
            <p className="whitespace-pre-line leading-8 text-gray-200">{durood.translationEn}</p>
          </section>
        )}
      </article>

      <QuranBottomOrnament />
    </QuranBackground>
  )
}
