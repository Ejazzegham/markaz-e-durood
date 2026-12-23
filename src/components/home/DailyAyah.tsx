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
    <section className="mx-auto max-w-3xl px-4 py-10 text-center">
      <h2 className="mb-4 text-xl font-bold text-gold-500">Ayah of the day</h2>
      <p dir="rtl" lang="ar" className="font-arabic text-3xl !leading-[2.3] text-white">{ayah.ar}</p>
      {ayah.tr && <p dir="auto" className="mt-3 leading-loose text-gray-300">{ayah.tr}</p>}
      <a href={`/quran/surah/${ayah.ref.split(':')[0]}`} className="mt-3 inline-block text-sm text-gold-300">Surah {ayah.ref}</a>
    </section>
  )
}
