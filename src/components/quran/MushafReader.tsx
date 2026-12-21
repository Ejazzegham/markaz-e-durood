'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { SURAHS } from '@/lib/quran/surahs'
import { RECITERS, TARJUMA, TAFSEER_BOOKS, type ReaderLang } from '@/lib/quran/constants'
import { fetchLocalSurah, fetchTafsirFrom } from '@/lib/quran/api'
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
  const [panel, setPanel] = useState(true)
  const [trLang, setTrLang] = useState<ReaderLang>('ur')
  const [tfLang, setTfLang] = useState<ReaderLang>('ur')
  const [bookId, setBookId] = useState(TAFSEER_BOOKS[0].id)
  const [trNote, setTrNote] = useState('')
  const [tafsir, setTafsir] = useState('')
  const [tafsirFrom, setTafsirFrom] = useState(0)
  const trBox = useRef<HTMLDivElement>(null)
  const tfBox = useRef<HTMLDivElement>(null)
  const book = TAFSEER_BOOKS.find((b) => b.id === bookId) ?? TAFSEER_BOOKS[0]
  const [error, setError] = useState('')
  const [urdu, setUrdu] = useState(26)
  useEffect(() => {
    try {
      const n = Number(localStorage.getItem('mq-urdu-size')); if (n) setUrdu(n)
      const p = JSON.parse(localStorage.getItem('mq-reader') || '{}')
      if (p.trLang) setTrLang(p.trLang)
      if (p.tfLang) setTfLang(p.tfLang)
      if (TAFSEER_BOOKS.some((b) => b.id === p.bookId)) setBookId(p.bookId)
      if (p.panel === false) setPanel(false)
    } catch {}
  }, [])
  const remember = (patch: Record<string, unknown>) => {
    try { localStorage.setItem('mq-reader', JSON.stringify({ ...JSON.parse(localStorage.getItem('mq-reader') || '{}'), ...patch })) } catch {}
  }
  const chooseTr = (l: ReaderLang) => { setTrLang(l); remember({ trLang: l }) }
  const chooseTf = (l: ReaderLang) => { setTfLang(l); remember({ tfLang: l }) }
  const chooseBook = (id: string) => { setBookId(id); remember({ bookId: id }) }
  const togglePanel = () => setPanel((o) => { remember({ panel: !o }); return !o })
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

  // Full tarjuma for every ayah on the page (Urdu from the API, English from local files)
  useEffect(() => {
    let off = false
    setTrans({}); setTrNote('')
    const src = TARJUMA[trLang]
    if (src.kind === 'alquran') {
      get(`${API}/${path}/${number}/${src.edition}`)
        .then((j) => !off && setTrans(Object.fromEntries(j.data.ayahs.map((a: any) => [a.number, a.text]))))
        .catch(() => !off && setError('Translation could not load. Check your internet and reload.'))
    } else if (src.kind === 'local' && verses.length) {
      const surahs = Array.from(new Set(verses.map((v) => v.s)))
      Promise.all(surahs.map((s) => fetchLocalSurah(src.dir, s).then((m) => [s, m] as const)))
        .then((files) => {
          if (off) return
          const bySurah = new Map(files)
          setTrans(Object.fromEntries(verses.map((v) => [v.g, bySurah.get(v.s)?.[v.n] ?? ''])))
        })
        .catch(() => !off && setTrNote('This translation is not added to the site yet.'))
    }
    return () => { off = true }
  }, [path, number, trLang, trLang === 'en' ? verses : null]) // eslint-disable-line react-hooks/exhaustive-deps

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

  // Tafseer of the selected ayah (first ayah until the reader taps one)
  const tfAyah = sel ?? verses[0]
  useEffect(() => {
    if (!tfAyah || !panel) return
    let off = false
    setTafsir('…'); setTafsirFrom(0)
    fetchTafsirFrom(book[tfLang], tfAyah.s, tfAyah.n)
      .then((r) => { if (!off) { setTafsir(r.text); setTafsirFrom(r.from) } })
      .catch((e) => {
        if (off) return
        if (e?.message === 'missing') setTafsir(tfLang === 'ur' ? `${book.urLabel} ابھی ویب سائٹ میں شامل نہیں کی گئی۔` : `${book.label} (English) is not added to the site yet.`)
        else setTafsir(tfLang === 'ur' ? 'اس آیت کی تفسیر دستیاب نہیں۔' : 'Tafseer is not available for this ayah.')
      })
    tfBox.current?.scrollTo({ top: 0 })
    return () => { off = true }
  }, [tfAyah?.g, panel, bookId, tfLang]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the highlighted translation line in view inside its column
  useEffect(() => {
    if (!sel || !trBox.current) return
    const el = trBox.current.querySelector<HTMLElement>(`[data-g="${sel.g}"]`)
    if (el) trBox.current.scrollTo({ top: el.offsetTop - trBox.current.clientHeight / 3, behavior: 'smooth' })
  }, [sel, trans])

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
    <div className={`mq${panel ? ' mq-has-panel' : ''}`}>
      <div className="mq-bar">
        <Link href="/quran/translation">Index</Link>
        <select aria-label="Qari" value={settings.reciterEdition} onChange={(e) => settings.setReciterEdition(e.target.value)}>
          {qaris.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <button disabled={!current || !audio[current.g]} onClick={() => (continuous ? stop() : playAll(current!.g))}>
          {continuous ? 'Stop' : `Play from ${key}`}
        </button>
        <button onClick={togglePanel}>{panel ? 'Hide' : 'Show'} Tarjuma &amp; Tafseer</button>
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
                      onClick={() => setSel(v)}>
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
        <section className="mq-panel mq-split" aria-label="Translation and tafseer">
          <div className="mq-col">
            <div className="mq-tabs">
              <b>{trLang === 'ur' ? `ترجمہ ${TARJUMA.urLabel}` : `${TARJUMA.label} Translation`}</b>
              <span className="mq-lang">
                <button className={trLang === 'ur' ? 'on' : ''} onClick={() => chooseTr('ur')}>اردو</button>
                <button className={trLang === 'en' ? 'on' : ''} onClick={() => chooseTr('en')}>English</button>
              </span>
            </div>
            <div ref={trBox} className={`mq-text mq-tr ${trLang === 'ur' ? 'font-urdu' : 'mq-en'}`} lang={trLang} dir={trLang === 'ur' ? 'rtl' : 'ltr'}
              style={{ fontSize: trLang === 'ur' ? urdu : Math.round(urdu * 0.68) }}>
              {trNote ? <p>{trNote}</p> : verses.map((v) => (
                <p key={v.g} data-g={v.g} className={sel?.g === v.g ? 'on' : ''}
                  onClick={() => { setSel(v); document.getElementById(anchor(v))?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }}>
                  <span className="mq-num">{trLang === 'ur' ? ud(v.n) : v.n}</span> {trans[v.g] ?? '…'}
                </p>
              ))}
            </div>
          </div>
          <div className="mq-col">
            <div className="mq-tabs">
              {TAFSEER_BOOKS.map((b) => (
                <button key={b.id} className={b.id === bookId ? 'on' : ''} onClick={() => chooseBook(b.id)}>
                  {tfLang === 'ur' ? b.urLabel : `Tafseer ${b.label}`}
                </button>
              ))}
              <span className="mq-lang">
                <button className={tfLang === 'ur' ? 'on' : ''} onClick={() => chooseTf('ur')}>اردو</button>
                <button className={tfLang === 'en' ? 'on' : ''} onClick={() => chooseTf('en')}>English</button>
              </span>
              <b>{tfAyah ? `${tfAyah.s}:${tfAyah.n}` : ''}</b>
            </div>
            <div ref={tfBox} className={`mq-text ${tfLang === 'ur' ? 'font-urdu' : 'mq-en'}`} lang={tfLang} dir={tfLang === 'ur' ? 'rtl' : 'ltr'}
              style={{ fontSize: tfLang === 'ur' ? urdu : Math.round(urdu * 0.68) }}>
              {tfAyah && tafsirFrom > 0 && tafsirFrom !== tfAyah.n && (
                <p className="mq-note">{tfLang === 'ur' ? `یہ تفسیر آیت ${ud(tafsirFrom)} سے شروع ہوتی ہے اور اس آیت کو بھی شامل کرتی ہے۔` : `This tafseer starts at ayah ${tafsirFrom} and covers this ayah too.`}</p>
              )}
              {tafsir}
            </div>
          </div>
          <div className="mq-panel-tools">
            <button aria-label="Smaller text" onClick={() => resizeUrdu(-3)}>A−</button>
            <button aria-label="Larger text" onClick={() => resizeUrdu(3)}>A+</button>
            <button aria-label="Close" onClick={togglePanel}>✕</button>
          </div>
        </section>
      )}
    </div>
  )
}
