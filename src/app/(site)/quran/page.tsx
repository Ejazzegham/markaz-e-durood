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
    title: 'With Tajwid',
    urdu: 'قرآنِ پاک مع تجوید',
    text: 'Read the 16 line colour coded Mushaf, page by page.',
    points: ['Colour coded Tajwid rules', 'All 30 Para', 'Offline reading'],
    action: 'Start Reading',
    tone: 'from-[#0f5a3c] to-[#072418]',
  },
  {
    href: '/quran/translation',
    Icon: FaLanguage,
    title: 'Translation & Tafseer',
    urdu: 'ترجمہ اور تفسیر',
    text: 'Read and listen by Surah or Para, with meaning and explanation.',
    points: ['Urdu & English Tarjuma', 'Tafseer', 'Audio and bookmarks'],
    action: 'Open Quran',
    tone: 'from-[#163f66] to-[#081c30]',
  },
]

export default function QuranHomePage() {
  return (
    <QuranBackground>
      <QuranTitleBar backHref="/" icon={<FaQuran className="text-gold-500 text-xl" />} titleWhite="Quran" titleGold="Pak" subtitle="Choose how you would like to read" />

      <p dir="rtl" lang="ar" className="mb-6 text-center font-arabic text-2xl leading-loose text-gold-300 sm:text-3xl">
        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
      </p>

      <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-2">
        {CARDS.map(({ href, Icon, title, urdu, text, points, action, tone }) => (
          <Link key={href} href={href}
            className={`group flex flex-col rounded-xl border border-gold-500/40 bg-gradient-to-br p-2 shadow-xl shadow-black/30 transition-all duration-300 hover:-translate-y-1 hover:border-gold-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-500 ${tone}`}>
            <span className="flex flex-1 flex-col rounded border border-gold-500/20 p-5 sm:p-7">
              <span className="mb-5 flex items-center justify-between gap-4">
                <span className="rounded border border-gold-500 bg-gold-500/10 p-4 text-3xl text-gold-500 transition-transform group-hover:scale-110">
                  <Icon />
                </span>
                <span dir="rtl" lang="ur" className="ph-ursub">{urdu}</span>
              </span>
              <h2 className="mb-2 text-white">{title}</h2>
              <span className="mb-4 block text-sm leading-relaxed text-gray-300">{text}</span>
              <span className="mb-6 block divide-y divide-white/10 border-y border-white/10">
                {points.map((p) => (
                  <span key={p} className="flex items-center gap-3 py-2.5 text-sm text-gray-200">
                    <FaCheck className="text-xs text-gold-500" /> {p}
                  </span>
                ))}
              </span>
              <span className="mt-auto flex items-center justify-center gap-2 rounded bg-gradient-to-r from-gold-400 to-gold-600 py-3 text-sm font-bold uppercase text-green-950">
                {action} <FaArrowRight className="transition-transform group-hover:translate-x-1" />
              </span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <Link href="/quran/bookmarks" className="rounded border border-gold-500/40 px-6 py-3 text-sm font-semibold text-gold-300 hover:bg-gold-500/10">
          My Bookmarks
        </Link>
      </div>

      <QuranBottomOrnament caption="Read, listen and reflect upon the words of Allah ﷻ" />
    </QuranBackground>
  )
}
