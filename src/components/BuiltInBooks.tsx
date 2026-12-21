'use client'

import { useEffect, useState } from 'react'
import { FaBookOpen, FaDownload, FaCheck } from 'react-icons/fa'

// Books that ship with the website, so they can be read without internet.
const BOOKS = [
  { id: 'risala', title: 'رسالہ روحی شریف', sub: 'Risala Roohi Sharif · with Urdu translation', size: '14.8 MB' },
  { id: 'shajra', title: 'شجرہ مبارکہ', sub: 'Shajra Mubarakah · Silsila Sarwari Qadri', size: '1.3 MB' },
]
const FILES = BOOKS.flatMap((b) => [`/books/${b.id}.html`, `/books/${b.id}.pdf`, `/books/${b.id}.jpg`]).concat(['/books/pages/risala-01.jpg', '/books/pages/risala-02.jpg', '/books/pages/risala-03.jpg', '/books/pages/risala-04.jpg', '/books/pages/risala-05.jpg', '/books/pages/risala-06.jpg', '/books/pages/risala-07.jpg', '/books/pages/risala-08.jpg', '/books/pages/risala-09.jpg', '/books/pages/risala-10.jpg', '/books/pages/risala-11.jpg', '/books/pages/risala-12.jpg', '/books/pages/shajra-1.jpg'])
const btn = 'flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold'

export default function BuiltInBooks() {
  const [state, setState] = useState<'no' | 'saving' | 'yes' | 'error'>('no')

  useEffect(() => {
    if (!('caches' in window)) return
    caches.open('books-v2').then((c) => Promise.all(FILES.map((f) => c.match(f))))
      .then((hits) => hits.every(Boolean) && setState('yes')).catch(() => {})
  }, [])

  const save = async () => {
    setState('saving')
    try {
      const shell = await caches.open('tajweed-shell-v1')
      const res = await fetch('/resources/books', { cache: 'reload' })
      if (!res.ok) throw new Error('page')
      const html = await res.clone().text()
      await shell.put('/resources/books', res)
      const assets = new Set<string>(html.match(/\/_next\/static\/[^"'\\\s)]+\.(?:js|css|woff2)/g) || [])
      performance.getEntriesByType('resource').forEach((r) => {
        const u = new URL(r.name)
        if (u.origin === location.origin && u.pathname.startsWith('/_next/static/')) assets.add(u.pathname)
      })
      await Promise.all(Array.from(assets).map((a) => shell.add(a).catch(() => {})))
      await (await caches.open('books-v2')).addAll(FILES)
      setState('yes')
    } catch {
      setState('error')
    }
  }

  return (
    <section className="mb-10">
      <div className="grid gap-5 md:grid-cols-2">
        {BOOKS.map((b) => (
          <article key={b.id} className="flex gap-4 rounded-2xl border border-gold-500/30 bg-green-900/60 p-4 shadow-xl shadow-black/30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/books/${b.id}.jpg`} alt={b.title} className="h-48 w-32 shrink-0 rounded-lg border border-gold-500/30 object-cover object-top" />
            <div className="flex min-w-0 flex-1 flex-col">
              <h2 className="font-urdu text-2xl leading-loose text-white" dir="rtl">{b.title}</h2>
              <p className="mb-3 text-xs text-gray-400">{b.sub}</p>
              <div className="mt-auto grid gap-2">
                <a href={`/books/${b.id}.html`} className={`${btn} bg-gradient-to-b from-gold-400 to-gold-600 text-green-950`}><FaBookOpen /> Read</a>
                <a href={`/books/${b.id}.pdf`} download className={`${btn} border border-gold-500/40 text-gold-400`}><FaDownload /> PDF ({b.size})</a>
              </div>
            </div>
          </article>
        ))}
      </div>
      <button onClick={save} disabled={state === 'saving' || state === 'yes'} className={`${btn} mx-auto mt-4 border border-gold-500/30 text-gray-200 disabled:opacity-70`}>
        {state === 'yes' ? <FaCheck /> : <FaDownload />}
        {state === 'yes' ? 'Offline ready' : state === 'saving' ? 'Saving…' : state === 'error' ? 'Could not save. Try again' : 'Save both books for offline (20 MB)'}
      </button>
    </section>
  )
}
