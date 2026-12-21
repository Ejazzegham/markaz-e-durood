import type { Metadata } from 'next'
import Link from 'next/link'
import { FaQuran, FaBookOpen, FaLanguage, FaArrowRight, FaCheck } from 'react-icons/fa'
import QuranBackground, { QuranBottomOrnament } from '@/components/quran/QuranBackground'
import QuranTitleBar from '@/components/quran/QuranTitleBar'

export const metadata: Metadata = { title: 'Quran e Pak' }

const CARDS = [
  {
    href: '/quran/tajweed',
    Icon: FaBookOpen,
    title: 'Quran e Pak',
    gold: 'With Tajwid',
    text: 'Read the 16 line colour coded Mushaf, page by page.',
    points: ['Colour coded Tajwid rules', 'All 30 Para', 'Offline reading'],
    action: 'Start Reading',
  },
  {
    href: '/quran/translation',
    Icon: FaLanguage,
    title: 'Quran e Pak',
    gold: 'With Translation & Tafseer',
    text: 'Read and listen by Surah or Para, with meaning and explanation.',
    points: ['Urdu & English Tarjuma', 'Tafseer', 'Audio and bookmarks'],
    action: 'Open Quran',
  },
]

export default function QuranHomePage() {
  return (
    <QuranBackground>
      <QuranTitleBar backHref="/" icon={<FaQuran className="text-gold-500 text-xl" />} titleWhite="Quran" titleGold="Pak" subtitle="Choose how you would like to read" />

      <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto py-4">
        {CARDS.map(({ href, Icon, title, gold, text, points, action }) => (
          <Link key={href} href={href}
            className="group relative flex flex-col items-center text-center p-8 sm:p-10 rounded-3xl overflow-hidden bg-gradient-to-b from-green-850/90 to-green-900/60 border border-gold-500/25 shadow-2xl shadow-black/30 hover:border-gold-500 hover:-translate-y-1 transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-500">
            <span className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-gold-500 to-transparent" />
            <span className="p-5 mb-6 rounded-2xl bg-gold-500/15 border border-gold-500/30 text-gold-500 text-4xl group-hover:scale-105 transition-transform">
              <Icon />
            </span>
            <h2 className="text-white text-2xl sm:text-3xl font-bold">{title}</h2>
            <p className="text-gold-500 text-lg font-semibold mb-3">{gold}</p>
            <p className="text-gray-300 text-sm leading-relaxed mb-6">{text}</p>
            <ul className="space-y-2 mb-8">
              {points.map((p) => (
                <li key={p} className="flex items-center justify-center gap-2 text-gray-400 text-sm">
                  <FaCheck className="text-gold-500 text-xs" /> {p}
                </li>
              ))}
            </ul>
            <span className="mt-auto flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-b from-gold-400 to-gold-600 text-[#0b1d12] text-sm font-bold">
              {action} <FaArrowRight />
            </span>
          </Link>
        ))}
      </div>

      <QuranBottomOrnament caption="Read, listen and reflect upon the words of Allah ﷻ" />
    </QuranBackground>
  )
}
