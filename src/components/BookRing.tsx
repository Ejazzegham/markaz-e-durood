'use client'

import { useEffect, useRef, useState } from 'react'
import { readerLink } from '@/lib/readerUi'
import type { SliderBook } from './BookSlider'

type Scene = { next(): void; prev(): void; toggleGlobe(): boolean; dispose(): void }

export default function BookRing({ books }: { books: SliderBook[] }) {
  const box = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)
  const [index, setIndex] = useState(0)
  const [satellite, setSatellite] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  // rebuild only when a book is added, removed or edited
  const key = books.map((b) => `${b.title}|${b.coverUrl}`).join('\n')

  useEffect(() => {
    const element = box.current
    if (!element || !books.length) return
    let cancelled = false
    setStatus('loading')
    setSatellite(false)
    import('./book-ring/scene')
      .then((m) => m.createBookScene(element, books, (i: number) => !cancelled && setIndex(i)))
      .then((created: Scene) => {
        if (cancelled) return created.dispose()
        scene.current = created
        setStatus('ready')
      })
      .catch((error) => {
        console.error(error)
        if (!cancelled) setStatus('failed')
      })
    return () => {
      cancelled = true
      scene.current?.dispose()
      scene.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const current = books[index] ?? books[0]
  if (!current) return null
  const button = 'rounded border border-gold-500/50 px-5 py-2 text-sm text-gold-300 hover:bg-gold-500/10'

  return (
    <div
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') scene.current?.prev()
        if (e.key === 'ArrowRight') scene.current?.next()
      }}
    >
      <div className="relative" style={{ minHeight: 360 }}>
        <div ref={box} />
        {status !== 'ready' && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-gold-300">
            {status === 'loading' ? 'Loading books…' : '3D view is not available on this device. All books are listed below.'}
          </p>
        )}
      </div>
      <p dir="auto" aria-live="polite" className="mt-3 text-center font-urdu text-xl !leading-[2.2] text-white">{current.title}</p>
      <p className="text-center text-xs text-gray-500">{index + 1} of {books.length}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button type="button" aria-label="Previous book" onClick={() => scene.current?.prev()} className={button}>‹</button>
        {current.pdfUrl && <a href={readerLink(current.pdfUrl)} className="rounded bg-gold-500 px-6 py-2 text-sm font-semibold text-green-950">Read</a>}
        {current.pdf && <a href={current.pdf} download className={button}>Download PDF</a>}
        <button type="button" aria-label="Next book" onClick={() => scene.current?.next()} className={button}>›</button>
        <button type="button" onClick={() => setSatellite(!!scene.current?.toggleGlobe())} className={button}>
          {satellite ? 'Gold globe' : 'Satellite globe'}
        </button>
      </div>
    </div>
  )
}
