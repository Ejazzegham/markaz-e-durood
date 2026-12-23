'use client'

import { useEffect, useState } from 'react'
import { readerLink, styleReader } from '@/lib/readerUi'

export default function ReadPage() {
  const [src, setSrc] = useState('')

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('src') || ''
    if (readerLink(value) !== value) setSrc(value)
    else window.location.replace('/resources/books')
  }, [])

  const back = () => {
    if (window.history.length > 1) window.history.back()
    else window.location.href = '/resources/books'
  }

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-green-950">
      <div className="flex items-center border-b border-gold-500/40 px-3 py-2">
        <button type="button" onClick={back} className="rounded-full border border-gold-500 px-5 py-2 text-sm font-semibold text-gold-300">← Back</button>
      </div>
      {src && <iframe src={src} title="Reading page" onLoad={(e) => styleReader(e.currentTarget)} className="w-full flex-1 border-0" />}
    </div>
  )
}
