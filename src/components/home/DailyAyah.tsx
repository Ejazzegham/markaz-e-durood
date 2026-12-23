'use client'

import { useEffect, useState } from 'react'
import { DEFAULT_TRANSLATION_EDITION } from '@/lib/quran/constants'

export default function DailyAyah() {
  const [ayah, setAyah] = useState<{ ar: string; tr?: string; ref: string }>()

  useEffect(() => {
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000)
    const surah = ((day * 37) % 114) + 1
    const load = async () => {
      const list = await (await fetch(`/quran-data/${surah}.json`)).json()
      const i = day % list.length
      const ref = `${surah}:${list[i].n}`
      setAyah({ ar: list[i].t, ref })
      const res = await (await fetch(`https://api.alquran.cloud/v1/surah/${surah}/${DEFAULT_TRANSLATION_EDITION}`)).json()
      setAyah({ ar: list[i].t, ref, tr: res.data.ayahs[i]?.text })
    }
    load().catch(() => {})
  }, [])

  if (!ayah) return null
  return (
    <section className="px-4 py-12">
      <div className="mx-auto max-w-3xl rounded-t-[10rem] border-2 border-gold-500 bg-gradient-to-b from-green-900 to-green-950 p-2 shadow-2xl">
        <div className="rounded-t-[9.5rem] border border-gold-500/40 px-5 pb-8 pt-14 text-center sm:px-12">
          <h2 className="text-xl font-bold text-gold-500">Ayah of the day</h2>
          <div aria-hidden className="mx-auto my-4 h-px w-32 bg-gradient-to-r from-transparent via-gold-500 to-transparent" />
          <p dir="rtl" lang="ar" className="font-arabic text-3xl !leading-[2.3] text-white sm:text-4xl">{ayah.ar}</p>
          {ayah.tr && <p dir="auto" className="mt-5 border-t border-gold-500/20 pt-5 text-lg !leading-loose text-gray-200">{ayah.tr}</p>}
          <a href={`/quran/surah/${ayah.ref.split(':')[0]}`} className="mt-6 inline-block rounded-full bg-gold-500 px-6 py-2 text-sm font-semibold text-green-950">Read Surah {ayah.ref}</a>
        </div>
      </div>
    </section>
  )
}
