'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FaHeart, FaCopy, FaCheck } from 'react-icons/fa'
import { DUROODS } from '@/data/duroods'

type View = 'both' | 'urdu' | 'english'

const VIEWS: { key: View; label: string }[] = [
  { key: 'both', label: 'Urdu + English' },
  { key: 'urdu', label: 'اردو' },
  { key: 'english', label: 'English' },
]

// The source text separates each verse/phrase with a ❁ ornament, which the
// Arabic font does not contain. Split on it and draw our own ornament instead.
const ORNAMENT = '❁'
const splitVerses = (text: string) =>
  text.split(ORNAMENT).map((v) => v.trim()).filter(Boolean)

export default function DuroodResources() {
  const [view, setView] = useState<View>('both')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1800)
    } catch {
      /* clipboard unavailable — fail silently */
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-16 px-4">
      <div className="max-w-4xl mx-auto">
        <Link href="/resources" className="inline-flex items-center gap-2 text-green-600 hover:text-green-800 mb-6">
          ← Back to Resources
        </Link>

        <h1 className="text-4xl font-bold text-green-900 mb-3 flex items-center gap-3">
          <FaHeart className="text-red-500" />
          Durood Shareef
        </h1>
        <p className="text-gray-600 mb-8 max-w-2xl">
          Durood Shareef is a way of sending blessings and salutations upon the Prophet Muhammad ﷺ.
          Read the full Arabic text of each Durood below with its Urdu and English translation.
        </p>

        {/* Translation switcher */}
        <div className="sticky top-16 z-20 -mx-4 px-4 py-3 bg-gray-50/90 backdrop-blur border-b border-gray-200 mb-8">
          <div
            role="tablist"
            aria-label="Translation language"
            className="inline-flex rounded-full bg-white border border-gray-200 p-1 shadow-sm"
          >
            {VIEWS.map((v) => (
              <button
                key={v.key}
                role="tab"
                aria-selected={view === v.key}
                onClick={() => setView(v.key)}
                className={`px-4 py-1.5 rounded-full text-sm transition-colors ${
                  view === v.key
                    ? 'bg-green-800 text-white shadow'
                    : 'text-gray-600 hover:text-green-800'
                } ${v.key === 'urdu' ? 'font-urdu !leading-normal text-base' : 'font-semibold'}`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Durood cards */}
        <div className="space-y-8">
          {DUROODS.map((d) => {
            const verses = splitVerses(d.arabic)
            const copyText = `${d.name}\n\n${verses.join('\n')}\n\n${d.translationUr}\n\n${d.translationEn}`
            return (
              <article
                key={d.id}
                id={d.id}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden scroll-mt-40"
              >
                {/* Header */}
                <header className="flex items-start justify-between gap-4 px-6 py-5 bg-gradient-to-r from-green-900 to-green-800">
                  <div className="min-w-0">
                    <h2 className="text-xl md:text-2xl font-bold text-white">{d.name}</h2>
                    <p className="text-gold-300 text-sm mt-1">{d.subtitle}</p>
                  </div>
                  <button
                    onClick={() => copy(d.id, copyText)}
                    className="flex-shrink-0 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm transition-colors"
                    aria-label={`Copy ${d.name}`}
                  >
                    {copiedId === d.id ? <FaCheck className="text-gold-300" /> : <FaCopy />}
                    <span className="hidden sm:inline">{copiedId === d.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </header>

                {/* Arabic — Bombay Black */}
                <div className="px-6 pt-8 pb-6 bg-[#fbf8ee]" dir="rtl" lang="ar">
                  {verses.map((v, i) => (
                    <div key={i}>
                      <p className="font-arabic text-center text-green-950 text-2xl md:text-[34px] !leading-[2.4]">
                        {v}
                      </p>
                      {i < verses.length - 1 && (
                        <div className="flex items-center justify-center gap-3 my-1 text-gold-500" aria-hidden="true">
                          <span className="h-px w-12 bg-gold-500/40" />
                          <span className="text-xs">✦</span>
                          <span className="h-px w-12 bg-gold-500/40" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Translations — Jameel Noori for Urdu */}
                <div className="px-6 py-6 space-y-6">
                  {(view === 'both' || view === 'urdu') && (
                    <section>
                      <h3 className="text-xs font-semibold text-green-700 mb-2 font-urdu !leading-normal text-sm" dir="rtl" lang="ur">
                        اردو ترجمہ
                      </h3>
                      <p dir="rtl" lang="ur" className="font-urdu text-gray-800 text-lg md:text-xl text-justify">
                        {d.translationUr}
                      </p>
                    </section>
                  )}
                  {(view === 'both' || view === 'english') && (
                    <section>
                      <h3 className="text-xs font-semibold text-green-700 mb-2">English Translation</h3>
                      <p className="text-gray-700 leading-relaxed">{d.translationEn}</p>
                    </section>
                  )}
                </div>
              </article>
            )
          })}
        </div>

        {/* Benefits */}
        <div className="mt-12 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:p-8">
          <h2 className="text-2xl font-bold text-green-800 mb-3 flex items-center gap-2">
            <FaHeart className="text-red-500" />
            Benefits of Sending Durood
          </h2>
          <ul className="space-y-2 text-gray-700">
            <li>✓ Receives blessings from Allah</li>
            <li>✓ Increases love for the Prophet</li>
            <li>✓ Sins are forgiven</li>
            <li>✓ Ranks are elevated</li>
            <li>✓ Gets closer to the Prophet on Judgement Day</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
