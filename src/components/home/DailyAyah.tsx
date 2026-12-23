'use client'

import { useEffect, useState } from 'react'
import { DEFAULT_TRANSLATION_EDITION } from '@/lib/quran/constants'
import { SURAHS } from '@/lib/quran/surahs'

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
  const number = Number(ayah.ref.split(':')[0])
  const surah = SURAHS.find((x) => x.number === number)
  return (
    <section className="px-4 py-10 text-center">
      <h2>Ayah of the day</h2>
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border-2 border-gold-500 shadow-2xl md:grid-cols-[1fr_2fr]">
        <div className="flex flex-col items-center justify-center bg-gradient-to-br from-gold-400 to-gold-600 p-6 text-green-950">
          <p className="font-arabic text-3xl" lang="ar" dir="rtl">{surah?.arabicName}</p>
          <p className="mt-2 text-lg font-bold">Surah {surah?.name}</p>
          <p className="text-sm font-semibold">Surah {number}, Ayah {ayah.ref.split(':')[1]}</p>
        </div>
        <div className="bg-green-950 p-6 sm:p-8">
          <p dir="rtl" lang="ar" className="font-arabic text-3xl !leading-[2.3] text-white">{ayah.ar}</p>
          {ayah.tr && <p dir="auto" className="mt-4 border-t border-gold-500/20 pt-4 text-lg !leading-loose text-gray-200">{ayah.tr}</p>}
          <a href={`/quran/surah/${number}`} className="mt-5 inline-block rounded-full border border-gold-500 px-6 py-2 text-sm text-gold-300">Read Surah</a>
        </div>
      </div>
    </section>
  )
}
