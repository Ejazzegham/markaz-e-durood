'use client'

import { usePathname } from 'next/navigation'

import { useState } from 'react'
import { DUROODS } from '@/data/duroods'
import { DEFAULT_TRANSLATION_EDITION, DEFAULT_RECITER_EDITION } from '@/lib/quran/constants'

const PAGES = ['/', '/quran', '/quran/bookmarks', '/quran/translation', '/quran/tajweed', '/durood-count', '/read', '/resources', '/resources/books', '/resources/durood']
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

// Downloads the Quran text, duroods, books and pages so they open without internet.
export default function OfflinePack() {
  const path = usePathname()
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    const saved = JSON.parse(localStorage.getItem('markaz-quran-settings-v1') || '{}')
    const editions = ['quran-uthmani', saved.translationEdition || DEFAULT_TRANSLATION_EDITION, saved.reciterEdition || DEFAULT_RECITER_EDITION]
    const lists = await Promise.all(['books', 'duroods'].map((m) => fetch(`/api/content/${m}`).then((r) => r.json()).then((d) => d.items || []).catch(() => [])))
    const files: string[] = lists.flat().flatMap((x: any) => [x.htmlUrl, x.pdfUrl, x.coverUrl]).filter((u) => u?.startsWith('/'))
    const jobs: [string, string][] = [
      ...[...PAGES, ...range(114).map((n) => `/quran/surah/${n}`), ...range(30).map((n) => `/quran/para/${n}`)].map((u): [string, string] => ['tajweed-shell-v1', u]),
      ...files.map((u): [string, string] => ['books-v4', u]),
      ...DUROODS.map((d): [string, string] => ['durood-audio-v1', `/audio/durood/${d.id}.mp3`]),
      ...range(114).map((n): [string, string] => ['med-data', `/quran-data/${n}.json`]),
      ...range(366).map((n): [string, string] => ['med-data', `/hadith/${n}.json`]),
      ...editions.flatMap((e) => [...range(114).map((n) => `surah/${n}`), ...range(30).map((n) => `juz/${n}`)].map((p): [string, string] => ['med-data', `https://api.alquran.cloud/v1/${p}/${e}`])),
    ]
    const assets = new Set<string>()
    let done = 0
    let failed = 0
    const worker = async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const [name, url] = job
        try {
          const cache = await caches.open(name)
          const res = await fetch(url)
          if (!res.ok) throw new Error()
          if (name === 'tajweed-shell-v1') {
            const html = await res.clone().text()
            html.match(/\/_next\/static\/[^"'\\\s)]+\.(?:js|css|woff2)/g)?.forEach((a) => assets.add(a))
          }
          await cache.put(url, res)
        } catch {
          failed++
        }
        setStatus(`Saving… ${++done} done, ${jobs.length} left`)
      }
    }
    await Promise.all([worker(), worker(), worker()])
    const shell = await caches.open('tajweed-shell-v1')
    await Promise.all(Array.from(assets).map((a) => shell.add(a).catch(() => { failed++ })))
    setStatus(failed ? `${failed} items were not saved. Tap to try again.` : 'Ready to use offline')
    setBusy(false)
  }

  // Only on the pages people read offline.
  if (!/^\/(quran|resources\/(books|durood))/.test(path)) return null

  return (
    <div className="py-4 text-center">
      <button onClick={save} disabled={busy} className="rounded-full border border-gold-500/40 bg-green-950 px-5 py-2.5 text-sm text-gold-300 disabled:opacity-70">
        {status || 'Save for offline use (about 200 MB)'}
      </button>
    </div>
  )
}
