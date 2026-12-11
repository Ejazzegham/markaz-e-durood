'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { SURAHS } from '@/lib/quran/surahs'
import { RECITERS } from '@/lib/quran/constants'
import { fetchTafsir } from '@/lib/quran/api'
import { useQuranSettings } from '@/contexts/QuranSettingsContext'
import { useAyahAudioPlayer } from '@/hooks/useAyahAudioPlayer'
import './mushaf.css'

type Verse = { g: number; n: number; t: string; r: number; p: number; c: number; e: number; s: number }
const API = 'https://api.alquran.cloud/v1'
const get = async (u: string) => {
  const r = await fetch(u)
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}
const ud = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d])
const STOPS = /[\u0614-\u0617\u06D6-\u06DC\u08D3-\u08E2\s]+$/

export default function MushafReader({ kind, number }: { kind: 'surah' | 'para'; number: number }) {
  const settings = useQuranSettings()
  const [verses, setVerses] = useState<Verse[]>([])
  const [bismillah, setBismillah] = useState('')
  const [trans, setTrans] = useState<Record<number, string>>({})
  const [audio, setAudio] = useState<Record<number, string>>({})
  const [qaris, setQaris] = useState(RECITERS.map((q) => [q.edition, q.label]))
  const [sel, setSel] = useState<Verse | null>(null)
  const [panel, setPanel] = useState<'tr' | 'tf' | null>(null)
  const [tafsir, setTafsir] = useState('')
  const [error, setError] = useState('')
  const [urdu, setUrdu] = useState(26)
  useEffect(() => {
    try { const n = Number(localStorage.getItem('mq-urdu-size')); if (n) setUrdu(n) } catch {}
  }, [])
  const resizeUrdu = (d: number) => setUrdu((u) => {
    const n = Math.min(48, Math.max(18, u + d))
    try { localStorage.setItem('mq-urdu-size', String(n)) } catch {}
    return n
  })
  const list = verses.map((v) => ({ number: v.g, audio: audio[v.g] }))
  const { playingNumber, continuous, stop, playAll } = useAyahAudioPlayer(list)
  const path = kind === 'surah' ? 'surah' : 'juz'

  useEffect(() => {
    let off = false
    setVerses([]); setSel(null); setError('')
    ;(async () => {
      const parts: number[][] = kind === 'surah' ? [[number, 1, 999]] : (await get('/quran-data/juz.json'))[number]
      const all = await Promise.all(parts.map(async ([s, from, to]) =>
        ((await get(`/quran-data/${s}.json`)) as Verse[]).filter((v) => v.n >= from && v.n <= to).map((v) => ({ ...v, s }))))
      const first = await get('/quran-data/1.json')
      if (off) return
      setBismillah(first[0].t.replace(STOPS, ''))
      setVerses(all.flat())
    })().catch(() => !off && setError('Could not load the Quran text. Please reload the page.'))
    return () => { off = true }
  }, [kind, number])

  useEffect(() => {
    let off = false
    setTrans({})
    get(`${API}/${path}/${number}/ur.kanzuliman`)
      .then((j) => !off && setTrans(Object.fromEntries(j.data.ayahs.map((a: any) => [a.number, a.text]))))
      .catch(() => !off && setError('Translation could not load. Check your internet and reload.'))
    return () => { off = true }
  }, [path, number])

  useEffect(() => {
    let off = false
    stop(); setAudio({})
    get(`${API}/${path}/${number}/${settings.reciterEdition}`)
      .then((j) => !off && setAudio(Object.fromEntries(j.data.ayahs.map((a: any) => [a.number, a.audio]))))
      .catch(() => !off && setError('This reciter’s audio could not load. Please choose another Qari.'))
    return () => { off = true }
  }, [path, number, settings.reciterEdition, stop])

  useEffect(() => {
    get(`${API}/edition?format=audio&language=ar&type=versebyverse`)
      .then((j) => setQaris(j.data.map((e: any) => [e.identifier, e.englishName])))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!sel || panel !== 'tf') return
    let off = false
    setTafsir('…')
    fetchTafsir('ur-tafseer-ibn-e-kaseer', sel.s, sel.n)
      .then((t) => !off && setTafsir(t))
      .catch(() => !off && setTafsir('تفسیر لوڈ نہیں ہو سکی۔ دوبارہ کوشش کریں۔'))
    return () => { off = true }
  }, [sel, panel])

  // Follow the ayah being recited
  useEffect(() => {
    const v = verses.find((x) => x.g === playingNumber)
    if (!v) return
    setSel(v)
    document.getElementById(anchor(v))?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [playingNumber]) // eslint-disable-line react-hooks/exhaustive-deps

  // Open bookmarked ayah (#ayah-N) and remember last read
  useEffect(() => {
    if (!verses.length) return
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: 'center' })
    settings.recordLastRead({ type: kind, number, ayahNumberInSurah: 1, label: kind === 'surah' ? `Surah ${SURAHS[number - 1].name}` : `Para ${number}` })
  }, [verses]) // eslint-disable-line react-hooks/exhaustive-deps

  const anchor = (v: Verse) => (kind === 'surah' ? `ayah-${v.n}` : `ayah-${v.s}-${v.n}`)
  const current = sel ?? verses[0]
  const key = current ? `${current.s}:${current.n}` : ''
  const size = settings.arabicFontSize
  const max = kind === 'surah' ? 114 : 30

  const groups: Verse[][] = []
  verses.forEach((v) => {
    const g = groups[groups.length - 1]
    if (g && g[0].s === v.s && g[0].r === v.r) g.push(v)
    else groups.push([v])
  })

  return (
    <div className="mq" style={panel ? { paddingBottom: '48vh' } : undefined}>
      <div className="mq-bar">
        <Link href="/quran">Index</Link>
        <select aria-label="Qari" value={settings.reciterEdition} onChange={(e) => settings.setReciterEdition(e.target.value)}>
          {qaris.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <button disabled={!current || !audio[current.g]} onClick={() => (continuous ? stop() : playAll(current!.g))}>
          {continuous ? 'Stop' : `Play from ${key}`}
        </button>
        <button onClick={() => setPanel(panel === 'tr' ? null : 'tr')}>Kanz-ul-Iman</button>
        <button onClick={() => setPanel(panel === 'tf' ? null : 'tf')}>Tafseer Ibn Kathir</button>
        {current && (
          <button onClick={() => settings.isBookmarked(key) ? settings.removeBookmark(key)
            : settings.addBookmark({ key, surahNumber: current.s, ayahNumberInSurah: current.n, surahName: SURAHS[current.s - 1].name })}>
            {settings.isBookmarked(key) ? '★ Saved' : '☆ Save'}
          </button>
        )}
        <button aria-label="Smaller text" onClick={() => { settings.setArabicFontSize(Math.max(22, size - 2)); resizeUrdu(-3) }}>A−</button>
        <button aria-label="Larger text" onClick={() => { settings.setArabicFontSize(Math.min(44, size + 2)); resizeUrdu(3) }}>A+</button>
      </div>
      {error && <p role="alert" className="text-center text-gold-400 mt-3">{error}</p>}

      <div className="mq-sheet">
        {groups.map((g) => {
          const { s, r } = g[0]
          const meta = SURAHS[s - 1]
          const rukus = g[g.length - 1]
          return (
            <div key={`${s}-${r}`}>
              {g[0].n === 1 && (
                <>
                  <div className="mq-title" dir="rtl">
                    <span>اٰیاتھا<br /><em>{ud(meta.versesCount)}</em></span>
                    <b>{meta.arabicName}<br /><small>{meta.revelationType === 'Makki' ? 'مکیۃ' : 'مدنیۃ'}</small></b>
                    <span>ترتیبھا<br /><em>{ud(s)}</em></span>
                  </div>
                  {s !== 1 && s !== 9 && <div className="mq-ar" style={{ fontSize: size + 3, textAlign: 'center' }}>{bismillah}</div>}
                </>
              )}
              <div className="mq-ar mq-ruku" lang="ar" style={{ fontSize: size }}>
                {g.map((v) => {
                  // U+08E2 (disputed ayah end) is in no web font; IndoPak mushafs print it as ۵
                  const text = v.t.replace(/\u08E2/g, '۵')
                  const stops = (text.match(STOPS)?.[0] ?? '').replace(/\s/g, '')
                  return (
                    <span key={v.g} id={anchor(v)} className={`mq-a${sel?.g === v.g ? ' on' : ''}`}
                      onClick={() => { setSel(v); setPanel((p) => p ?? 'tr') }}>
                      {text.replace(STOPS, '')}{'\u00a0'}
                      <span className="mq-end">{stops && <sup>{'\u00a0' + stops}</sup>}<b>{ud(v.n)}</b></span>{' '}
                    </span>
                  )
                })}
                {/* ruku mark only where the ruku really ends inside this view */}
                {rukus.e === 1 && (
                  <span className="mq-mark">
                    <i>ع</i>
                    <span style={{ top: 0 }}>{ud(r)}</span>
                    <span style={{ top: 32 }}>{ud(rukus.c)}</span>
                    {rukus.p > 0 && <span style={{ bottom: -2 }}>{ud(rukus.p)}</span>}
                  </span>
                )}
              </div>
            </div>
          )
        })}
        {!verses.length && !error && <p className="text-center py-16">Loading…</p>}
      </div>

      <div className="flex justify-between mt-6 text-gold-400">
        {number > 1 ? <Link href={`/quran/${kind}/${number - 1}`}>← Previous {kind}</Link> : <span />}
        {number < max && <Link href={`/quran/${kind}/${number + 1}`}>Next {kind} →</Link>}
      </div>

      {panel && current && (
        <section className="mq-panel" aria-label="Translation and tafseer">
          <div className="mq-tabs">
            <button className={panel === 'tr' ? 'on' : ''} onClick={() => setPanel('tr')}>Kanz-ul-Iman</button>
            <button className={panel === 'tf' ? 'on' : ''} onClick={() => setPanel('tf')}>Tafseer Ibn Kathir</button>
            <b>{key}</b>
            <button aria-label="Smaller Urdu text" onClick={() => resizeUrdu(-3)}>A−</button>
            <button aria-label="Larger Urdu text" onClick={() => resizeUrdu(3)}>A+</button>
            <button aria-label="Close" onClick={() => setPanel(null)}>✕</button>
          </div>
          <div className="mq-text font-urdu" lang="ur" style={{ fontSize: urdu }}>
            {panel === 'tr' ? trans[current.g] ?? '…' : tafsir}
          </div>
        </section>
      )}
    </div>
  )
}
