'use client'

import { readerLink } from '@/lib/readerUi'

import { useState } from 'react'

export interface SliderBook {
  title: string
  pdfUrl: string // the reading link
  pdf?: string | null // the download link
  coverUrl: string
}

const COLORS = ['#1d2b5c', '#122247', '#6b4423', '#14452f', '#5c1f16', '#3a2a5e', '#27456b', '#5e1733']

// 'shelf' is used on the Books page, 'flow' (cover flow) on the home page.
export default function BookSlider({ books, variant }: { books: SliderBook[]; variant: 'shelf' | 'flow' }) {
  const [index, setIndex] = useState(0)
  const [startX, setStartX] = useState<number | null>(null)
  const n = books.length
  if (!n) return null
  const current = index % n
  const go = (i: number) => setIndex((i + n) % n)
  const shelf = variant === 'shelf'
  const button = 'rounded-full border border-gold-500/50 px-5 py-2 text-sm text-gold-300 hover:bg-gold-500/10'

  return (
    <div>
      <div
        className="relative h-[340px] touch-pan-y overflow-hidden"
        onPointerDown={(e) => setStartX(e.clientX)}
        onPointerUp={(e) => {
          if (startX !== null && Math.abs(e.clientX - startX) > 40) go(current + (e.clientX < startX ? 1 : -1))
          setStartX(null)
        }}
      >
        {books.map((book, i) => {
          const d = ((i - current + n + Math.floor(n / 2)) % n) - Math.floor(n / 2)
          const a = Math.abs(d)
          const side = Math.sign(d)
          const open = d === 0
          const width = shelf && !open ? 56 : 180
          const transform = shelf
            ? `translateX(${d * 62 + side * 68}px)`
            : `perspective(900px) translateX(${d * 90 + side * 55}px) rotateY(${-side * 50}deg) scale(${open ? 1.05 : 0.85})`
          return (
            <button
              key={i}
              type="button"
              aria-label={book.title}
              onClick={() => go(i)}
              className="absolute left-1/2 overflow-hidden rounded-md border-2 border-gold-500/70 shadow-2xl transition-all duration-500 motion-reduce:transition-none"
              style={{
                top: shelf && !open ? 46 : 26,
                width,
                height: shelf && !open ? 260 : 280,
                marginLeft: -width / 2,
                transform,
                zIndex: 20 - a,
                opacity: a > 3 ? 0 : 1,
                pointerEvents: a > 3 ? 'none' : 'auto',
                background: COLORS[i % COLORS.length],
              }}
            >
              {shelf && !open ? (
                <span dir="rtl" className="flex h-full items-center justify-center font-urdu text-sm text-gold-300 [writing-mode:vertical-rl]">
                  {book.title}
                </span>
              ) : (
                <img src={book.coverUrl} alt="" draggable={false} className="h-full w-full object-cover" />
              )}
            </button>
          )
        })}
        {shelf && <div aria-hidden className="absolute inset-x-0 top-[306px] h-4 bg-gradient-to-b from-[#a9772f] to-[#5b3b14]" />}
      </div>

      <p dir="auto" aria-live="polite" className="text-center font-urdu text-xl !leading-[2.2] text-white">{books[current].title}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button type="button" aria-label="Previous book" onClick={() => go(current - 1)} className={button}>‹</button>
        <a href={readerLink(books[current].pdfUrl)} className="rounded-full bg-gold-500 px-6 py-2 text-sm font-semibold text-green-950">Read</a>
        {books[current].pdf && <a href={books[current].pdf!} download className={button}>Download PDF</a>}
        <button type="button" aria-label="Next book" onClick={() => go(current + 1)} className={button}>›</button>
      </div>
    </div>
  )
}
