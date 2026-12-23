'use client'

import TopSendersLeaderboard from '@/components/home/TopSendersLeaderboard'
import LiveDuroodCounter from '@/components/home/LiveDuroodCounter'
import { DuroodReminderCard } from '@/components/DuroodReminder'
import StayConnectedAppSection from '@/components/home/StayConnectedAppSection'
import DailyAyah from '@/components/home/DailyAyah'
import HomeBooks from '@/components/home/HomeBooks'
import DailyHadithSection from '@/components/home/DailyHadithSection'
import MissionSection from '@/components/home/MissionSection'
import YouTubeChannelSection from '@/components/home/YouTubeChannelSection'
import DateCalendarsSection from '@/components/home/DateCalendarsSection'
import PrayerTimesSection from '@/components/home/PrayerTimesSection'
import VisitorsWorldMap from '@/components/home/VisitorsWorldMap'
import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect, useRef } from 'react'
import { 
  FaQuran, 
  FaHeart, 
  FaGlobe,
  FaBookOpen,
  FaHeadphones,
  FaVideo,
  FaFilePdf,
  FaBlog,
  FaQuestionCircle,
  FaHands,
  FaArrowRight,
  FaUsers,
  FaFlag,
  FaCheckCircle,
  FaPlayCircle,
  FaMosque,
  FaFeatherAlt,
  FaDonate
} from 'react-icons/fa'

import { MdLibraryMusic, MdMenuBook } from 'react-icons/md'
import { GiPrayer, GiPearlNecklace, GiBookCover } from 'react-icons/gi'

// Animated stat — counts up from 0 to its target the moment it scrolls
// into view, then holds. Gives the impact numbers a "live" feel instead
// of sitting there as static text.
function AnimatedStat({
  target,
  suffix,
  label,
}: {
  target: number
  suffix: string
  label: string
}) {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const hasRun = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasRun.current) {
            hasRun.current = true
            const duration = 1800
            const start = performance.now()

            const tick = (now: number) => {
              const progress = Math.min((now - start) / duration, 1)
              const eased = 1 - Math.pow(1 - progress, 3)
              setCount(Math.round(target * eased))
              if (progress < 1) requestAnimationFrame(tick)
            }
            requestAnimationFrame(tick)
          }
        })
      },
      { threshold: 0.3 }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [target])

  return (
    <div ref={ref}>
      <div className="text-4xl font-bold text-yellow-400">
        {count.toLocaleString()}{suffix}
      </div>
      <div className="text-green-300 text-sm">{label}</div>
    </div>
  )
}

export default function Home() {
  // Live Durood Counter State — real total, polled periodically
  const [liveDuroodCount, setLiveDuroodCount] = useState<number | null>(null)
  const [justAdded, setJustAdded] = useState(0)
  const [tickKey, setTickKey] = useState(0)

  useEffect(() => {
    const fetchTotal = () => {
      fetch('/api/durood/stats', { cache: 'no-store' })
        .then((res) => res.json())
        .then((data) => {
          try { if (typeof data?.total === 'number') localStorage.setItem('markaz-durood-total', String(data.total)) } catch {}
          setLiveDuroodCount((prev) => {
            const next = typeof data?.total === 'number' ? data.total : prev
            if (prev && next !== null && next > prev) {
              setJustAdded(next - prev)
              setTickKey((k) => k + 1)
            }
            return next
          })
        })
        .catch(() => {})
    }

    // Show the last known total instantly, so a slow or failing server never shows 0
    try {
      const saved = Number(localStorage.getItem('markaz-durood-total'))
      if (saved > 0) setLiveDuroodCount((prev) => prev || saved)
    } catch {}
    fetchTotal()
    // refresh every 8 seconds while the tab is visible, and right away when
    // someone returns to the tab (the server keeps live running totals, so
    // this is cheap)
    const interval = setInterval(() => { if (!document.hidden) fetchTotal() }, 8000)
    const onVisible = () => { if (!document.hidden) fetchTotal() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  // Fade the "+xx" indicator out after each tick
  useEffect(() => {
    if (justAdded === 0) return
    const fade = setTimeout(() => setJustAdded(0), 1400)
    return () => clearTimeout(fade)
    // Intentionally keyed on tickKey only: tickKey bumps exactly once per
    // new justAdded value, so this correctly fires once per tick without
    // re-running again when justAdded resets to 0 a moment later.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickKey])

  // Slide strip — runs as a continuous CSS marquee (see .slides-marquee-*
  // in globals.css), so no JS timer or active-slide state is needed.
  const slides = [
    { id: 1, image: '/slides/s1.png', title: 'Slide 1' },
    { id: 2, image: '/slides/s2.png', title: 'Slide 2' },
    { id: 3, image: '/slides/s3.png', title: 'Slide 3' },
    { id: 4, image: '/slides/s4.png', title: 'Slide 4' }
  ]

  return (
    <div className="min-h-screen">

      {/* Hero Section - Text on Left, Image on Right */}
      <section className="relative min-h-[580px] h-auto overflow-hidden flex items-center pt-20 pb-10">
        {/* Background Image */}
        <Image
          src="/madina-hero.jpg"
          alt="Masjid Nabawi"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />

        {/* DUROOD BANNER - Transparent Background */}
        <div className="durood-banner">
          <div className="durood-scroll">
            {/* First Copy */}
            <div className="durood-item">
              <span className="star">✦</span>
              <bdi className="durood-ayah" lang="ar">إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا</bdi>
              <span className="star">✦</span>
              <span className="divider">|</span>
              <bdi className="font-urdu durood-translation" lang="ur">
                <span className="durood-translation-label">ترجمہ:</span> بیشک اللہ اور اس کے فرشتے نبی ﷺ پر درود بھیجتے ہیں، اے ایمان والو! تم بھی ان پر درود و سلام بھیجا کرو۔
              </bdi>
              <span className="star">✦</span>
            </div>

            {/* Second Copy */}
            <div className="durood-item">
              <span className="star">✦</span>
              <bdi className="durood-ayah" lang="ar">إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا</bdi>
              <span className="star">✦</span>
              <span className="divider">|</span>
              <bdi className="font-urdu durood-translation" lang="ur">
                <span className="durood-translation-label">ترجمہ:</span> بیشک اللہ اور اس کے فرشتے نبی ﷺ پر درود بھیجتے ہیں، اے ایمان والو! تم بھی ان پر درود و سلام بھیجا کرو۔
              </bdi>
              <span className="star">✦</span>
            </div>
          </div>
        </div>

        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#090d12] via-[#090d12]/90 to-[#090d12]/20" />

        {/* Decorative Glow */}
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_left,rgba(212,175,55,0.15),transparent_40%)]"></div>

        {/* Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-6 w-full">
          <div className="max-w-3xl text-center pt-3 sm:pt-4">
            <h2 className="text-gold-500 text-4xl sm:text-5xl md:text-6xl font-black uppercase mb-4 sm:mb-6">
              MARKAZ E DUROOD
            </h2>

            <p className="text-gray-300 text-base sm:text-lg md:text-xl leading-relaxed max-w-2xl mx-auto">
              Markaz e Durood is an Islamic non-profit organization working to spread
              the love of Prophet Muhammad ﷺ and encouraging Muslims worldwide to
              recite Durood Shareef daily.
            </p>

            <div className="flex flex-wrap justify-center gap-4 mt-10">
              <Link
                href="/durood-count"
                className="inline-flex items-center gap-2 bg-gold-500 hover:bg-gold-600 text-black px-8 py-4 rounded-lg font-semibold transition-all"
              >
                <FaHeart />
                Submit Durood
              </Link>

              <Link
                href="/account/donate"
                className="inline-flex items-center gap-2 border border-white/20 bg-white/5 backdrop-blur-md hover:bg-white/10 text-white px-8 py-4 rounded-lg font-semibold transition-all"
              >
                <FaDonate />
                Donate Now
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* ============================================
          LIVE DUROOD COUNTER — full-width band right below the hero.
          Desktop: all four blocks in one wide row. Mobile: stacked in two rows.
          ============================================ */}
      <section
        className="relative w-full border-y border-gold-500/20 px-3 sm:px-6 py-6 sm:py-8"
        style={{ background: 'linear-gradient(to bottom, #090d12, #071018)' }}
      >
        <div className="max-w-7xl mx-auto">
          <LiveDuroodCounter wide total={liveDuroodCount} justAdded={justAdded} tickKey={tickKey} />

          {/* Daily Durood reminder — sits directly below the live counter */}
          <div className="mt-4 sm:mt-5">
            <DuroodReminderCard full />
          </div>
        </div>
      </section>

      <div className="hs">
        <section className="px-4 py-10 text-center">
          <h2>Collect Durood Shareef</h2>
          <div className="mx-auto max-w-3xl rounded-3xl border-2 border-gold-500 bg-gradient-to-br from-[#6b4e10] to-green-900 p-6 shadow-2xl sm:p-10">
            <p dir="rtl" lang="ar" className="font-arabic text-3xl !leading-[2.2] text-white sm:text-4xl">صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا</p>
            <p className="mt-3 text-gray-100">Add your Durood to the global count.</p>
            <Link href="/durood-count" className="mt-5 inline-block rounded-full bg-gold-500 px-8 py-3 font-semibold text-green-950">Submit Durood</Link>
          </div>
        </section>
      </div>
      <div className="hs hs-ivory"><DailyAyah /></div>
      <div className="hs"><DailyHadithSection /></div>
      <div className="hs hs-ivory"><HomeBooks /></div>

      {/* ============================================
          CALENDARS + WORLDWIDE PRAYER TIMES
          ============================================ */}
      <div className="hs">
      <section className="py-14 sm:py-16 px-4" style={{ background: 'linear-gradient(to bottom, #071018, #02070d)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-gold-500 text-3xl sm:text-4xl font-bold mb-3">Today&apos;s Date &amp; Prayer Times</h2>
            <p className="text-gray-400 max-w-xl mx-auto text-sm sm:text-base">
              English, Islamic and Punjabi dates at a glance, accurate Namaz timings for anywhere in the world, and a live look at visitors joining us worldwide.
            </p>
            <div className="mt-5 flex justify-center">
              <div className="w-20 h-[2px] bg-gold-500"></div>
            </div>
          </div>

          <div className="mb-6">
            <DateCalendarsSection />
          </div>

          {/* Prayer Times (left) + Visitors Worldwide map (right) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <PrayerTimesSection />
            <div className="globe-rings"><VisitorsWorldMap /></div>
          </div>
        </div>
      </section>
      </div>

      {/* ============================================
          VISION IMAGE SECTION - Responsive
          ============================================ */}
      <section className="w-full">
        {/* Desktop Image - Hidden on mobile */}
        <div className="hidden md:block w-full">
          <Image
            src="/vision/v1.png"
            alt="Vision"
            width={1920}
            height={817}
            sizes="100vw"
            className="w-full h-auto object-cover"
          />
        </div>
        
        {/* Mobile Image - Hidden on desktop */}
        <div className="block md:hidden w-full">
          <Image
            src="/vision/m1.png"
            alt="Vision"
            width={1535}
            height={1049}
            sizes="100vw"
            className="w-full h-auto object-cover"
          />
        </div>
      </section>

      {/* Our Mission — bilingual (English/Urdu) statement with founder photo */}
      <div className="hs hs-ivory"><MissionSection /></div>

      {/* Full YouTube channel — Shorts pinned on top, every upload browsable
          via infinite scroll, and comments read right here on the site */}
      <div className="hs "><YouTubeChannelSection /></div>

      {/* Top Durood Senders — Today / Weekly / Monthly leaderboard with chart */}
      <div className="hs hs-ivory"><TopSendersLeaderboard /></div>

      {/* Features Section */}
      <section className="py-16 bg-gray-50 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: <FaQuran />, title: 'Authentic & Trusted', desc: 'Based on Quran Pak & Sunnah' },
              { icon: <MdMenuBook />, title: 'Learn & Understand', desc: 'Easy explanations & resources' },
              { icon: <FaHeadphones />, title: 'Listen & Recite', desc: 'Audio recitations & playlists' },
              { icon: <FaGlobe />, title: 'Share & Benefit', desc: 'Spread blessings worldwide' }
            ].map((item, i) => (
              <div key={i} className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all hover:-translate-y-1 text-center">
                <div className="text-4xl text-green-600 mb-4 flex justify-center">{item.icon}</div>
                <h3 className="text-xl font-semibold text-green-900 mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What We Offer */}
      <div className="hs">
      <section
        className="py-24 px-4"
        style={{
          background: 'linear-gradient(to bottom, #02070d, #071018)'
        }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-gold-500 text-5xl md:text-5xl font-bold mb-6">
              Explore Our Collections
            </h2>
            <div className="mt-5 flex justify-center">
              <div className="w-30 h-[2px] bg-gold-500"></div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
            {[
              {
                icon: <GiPrayer />, 
                title: 'Naat Shareef', 
                desc: 'Watch Beautiful Video Naat Collections and Sufi Kalam.', 
                link: '/resources/naat' 
              },
              {
                icon: <FaHeadphones />,
                title: 'Audio Library',
                desc: 'Listen to Durood recitations, Naats and Islamic audio content.',
                link: '/resources/audio'
              },
              {
                icon: <GiBookCover />,
                title: 'Books & PDFs',
                desc: 'Access Islamic books and downloadable resources.',
                link: '/resources/books'
              },
              {
                icon: <FaVideo />,
                title: 'Bayan',
                desc: 'Watch Spiritual, Heart-touching and Life Changing Bayan.',
                link: '/resources/bayan'
              },
              {
                icon: <FaBlog />,
                title: 'Articles & Insights',
                desc: 'Explore inspiring articles, research and Islamic knowledge.',
                link: '/blog'
              },
              {
                icon: <FaQuestionCircle />,
                title: 'Ask & Learn',
                desc: 'Submit your questions and receive authentic Islamic guidance.',
                link: '/resources/ask'
              }
            ].map((item, i) => (
              <Link
                key={i}
                href={item.link}
                style={{ background: ['#8e2450', '#1f5fa8', '#9a5b12', '#5b3a9b', '#0f766e', '#a8361f'][i % 6] }}
                className="
                  group
                  relative
                  h-[300px]
                  border
                  border-gold-500/25
                  rounded-xl
                  
                  overflow-hidden
                  transition-all
                  duration-500
                  hover:border-gold-500
                  hover:-translate-y-2
                  hover:shadow-[0_0_40px_rgba(212,175,55,0.15)]
                "
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-all duration-500 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.08),transparent_70%)]"></div>

                <div className="relative z-10 h-full flex flex-col items-center text-center p-5">
                  {/* Icon */}
                  <div className="h-13 flex items-start justify-center pt-0">
                    <div className="text-4xl text-gold-500">
                      {item.icon}
                    </div>
                  </div>

                  {/* Title */}
                  <div className="h-12 flex items-center justify-center">
                    <h3 className="text-white font-semibold text-x3 leading-tight">
                      {item.title}
                    </h3>
                  </div>

                  {/* Description */}
                  <div className="h-20 flex items-start justify-center">
                    <p className="text-white text-sm leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  {/* Button */}
                  <div className="mt-8">
                    <span className="text-gold-500 text-sm font-semibold flex items-center gap-2">
                      Explore
                      <FaArrowRight className="text-xs" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      </div>

      {/* Stats Section - Full Width */}
      <section className="py-16 bg-green-900 text-white px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <AnimatedStat target={500} suffix="K+" label="People Reached Worldwide" />
            <AnimatedStat target={50} suffix="+" label="Countries Covered" />
            <AnimatedStat target={100} suffix="+" label="Projects Completed" />
            <AnimatedStat target={100} suffix="%" label="Donation Transparency" />
          </div>
        </div>
      </section>

      {/* ============================================
          SLIDES STRIP - small, continuously running marquee
          ============================================ */}
      <section className="w-full bg-white py-6">
        <div className="slides-marquee-wrap">
          <div className="slides-marquee-track">
            {/* Two back-to-back copies create a seamless infinite loop */}
            {[...slides, ...slides].map((slide, i) => (
              <div key={`${slide.id}-${i}`} className="slides-marquee-item">
                <Image
                  src={slide.image}
                  alt={`Slide ${slide.id}`}
                  width={1536}
                  height={1024}
                  className="h-20 sm:h-28 md:h-32 w-auto rounded-lg border border-gold-500/10 shadow-md object-contain bg-white"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="hs hs-ivory hs-small"><StayConnectedAppSection /></div>
    </div>
  )
}