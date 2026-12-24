'use client'

import TopSendersLeaderboard from '@/components/home/TopSendersLeaderboard'
import ExploreCollections from '@/components/home/ExploreCollections'
import LiveDuroodCounter from '@/components/home/LiveDuroodCounter'
import { DuroodReminderCard } from '@/components/DuroodReminder'
import StayConnectedAppSection from '@/components/home/StayConnectedAppSection'
import DailyAyah from '@/components/home/DailyAyah'
import HomeBooks from '@/components/home/HomeBooks'
import ScrollReveal from '@/components/home/ScrollReveal'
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
  delay = 0,
}: {
  target: number
  suffix: string
  label: string
  delay?: number
}) {
  const [shown, setShown] = useState(false)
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
            setShown(true)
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
    <div
      ref={ref}
      className={`gf-stat transition-all duration-700 motion-reduce:transition-none ${shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <div className="gf-number text-3xl sm:text-4xl font-bold tabular-nums">
        {count.toLocaleString()}{suffix}
      </div>
      <div className="text-gold-100 text-sm">{label}</div>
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
            <h2 className="hero-title text-gold-500 text-4xl sm:text-5xl md:text-6xl font-black uppercase mb-4 sm:mb-6">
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

      <ScrollReveal />
      <div className="hs hs-ivory"><DailyAyah /></div>
      <div className="hs"><DailyHadithSection /></div>
      <div className="hs hs-ivory"><HomeBooks /></div>

      {/* ============================================
          CALENDARS + WORLDWIDE PRAYER TIMES
          ============================================ */}
      <div className="hs hs-ivory hs-wide">
      <section className="au py-6 px-3 sm:px-5">
        <style>{`
          .hs.hs-ivory > section.au { position: relative; background: linear-gradient(135deg, #06281c, #0f4a32, #0a3323, #06281c) !important; background-size: 300% 300% !important; border: 0 !important; animation: au-flow 10s ease infinite alternate; }
          .au::before { content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 3px; pointer-events: none; z-index: 20;
            background: linear-gradient(90deg, #d4af37, #fff3bd, #34d399, #d4af37); background-size: 200% 100%;
            -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: au-run 5s linear infinite alternate; }
          .au h2 { margin-bottom: .25rem !important; } .au h2::after { content: none !important; }
          .au-spark { position: absolute; bottom: 0; width: 4px; height: 4px; border-radius: 50%; background: #fff3bd; box-shadow: 0 0 10px 2px #d4af37; opacity: 0; animation: au-rise 8s linear infinite; }
          .au-date { position: relative; overflow: hidden; animation: au-flip .9s cubic-bezier(.2,1.4,.4,1) both, au-float 4s ease-in-out 1.5s infinite; }
          .au-date::after { content: ''; position: absolute; top: -20%; bottom: -20%; left: -60%; width: 35%; transform: skewX(-20deg); pointer-events: none; background: linear-gradient(90deg, transparent, rgba(255,255,255,.3), transparent); animation: au-sweep 4s ease-in-out infinite; }
          .au-day { display: inline-block; animation: au-pop 3s ease-in-out infinite; }
          .au-tile { animation: au-in .6s both; transition: translate .3s; } .au-tile:hover { translate: 0 -5px; }
          .au-now .au-medal { animation: au-glow 2s ease-in-out infinite; }
          @keyframes au-flow { to { background-position: 100% 100%; } }
          @keyframes au-run { to { background-position: 100% 0; } }
          @keyframes au-rise { 15% { opacity: 1; } 100% { opacity: 0; transform: translate(30px, -500px); } }
          @keyframes au-flip { from { opacity: 0; transform: perspective(900px) rotateY(-100deg) scale(.7); } }
          @keyframes au-float { 50% { transform: translateY(-4px); } }
          @keyframes au-sweep { 50%, 100% { left: 140%; } }
          @keyframes au-pop { 50% { scale: 1.1; } }
          @keyframes au-in { from { opacity: 0; transform: translateY(20px) scale(.8); } }
          @keyframes au-glow { 50% { box-shadow: 0 0 18px #fff3bd; transform: scale(1.08); } }
          @media (prefers-reduced-motion: reduce) { .au, .au::before, .au-spark, .au-date, .au-date::after, .au-day, .au-tile, .au-now .au-medal { animation: none !important; } }
        `}</style>
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: 20 }, (_, i) => (
            <span key={i} className="au-spark" style={{ left: `${(i * 47) % 100}%`, animationDelay: `${(i * 1.3) % 8}s` }} />
          ))}
        </div>
        <div className="relative max-w-7xl mx-auto">
          <div className="text-center mb-4">
            <h2 className="text-gold-500 text-3xl font-bold">Today&apos;s Date &amp; Prayer Times</h2>
            <p className="text-gray-300 text-sm">Three calendars, Namaz timings and our worldwide visitors</p>
          </div>

          <div className="mb-4">
            <DateCalendarsSection />
          </div>

          {/* Prayer Times (left) + Visitors Worldwide map (right) */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-4 items-stretch">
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
      <div className="hs hs-ivory hs-wide"><YouTubeChannelSection /></div>

      {/* Top Durood Senders — Today / Weekly / Monthly leaderboard with chart */}
      <div className="hs hs-ivory hs-wide"><TopSendersLeaderboard /></div>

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
      <div className="hs"><ExploreCollections /></div>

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

      {/* Stats Section - Full Width */}
      <section className="gf-bar relative py-4 bg-green-850 text-white px-4">
        <style>{`
          .gf-bar::before, .gf-bar::after { content: ""; position: absolute; left: 0; right: 0; height: 2px;
            background: linear-gradient(90deg, #D4AF37 35%, #fff6c8 50%, #D4AF37 65%); background-size: 200% 100%;
            animation: gf-run 3s linear infinite; }
          .gf-bar::before { top: 0; }
          .gf-bar::after { bottom: 0; animation-direction: reverse; }
          .gf-number { background: linear-gradient(100deg, #D4AF37 40%, #fff6c8 50%, #D4AF37 60%); background-size: 300% 100%;
            -webkit-background-clip: text; background-clip: text; color: transparent; animation: gf-shine 4s ease-in-out infinite; }
          .gf-stat + .gf-stat { border-left: 1px solid rgba(212, 175, 55, 0.4); }
          @media (max-width: 767px) { .gf-stat:nth-child(3) { border-left: 0; } }
          @keyframes gf-run { from { background-position: 200% 0; } to { background-position: 0 0; } }
          @keyframes gf-shine { 0% { background-position: 100% 0; } 60%, 100% { background-position: 0 0; } }
          @media (prefers-reduced-motion: reduce) { .gf-bar::before, .gf-bar::after, .gf-number { animation: none; } }
        `}</style>
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-4 text-center">
            <AnimatedStat target={500} suffix="K+" label="People Reached Worldwide" />
            <AnimatedStat target={50} suffix="+" label="Countries Covered" delay={150} />
            <AnimatedStat target={100} suffix="+" label="Projects Completed" delay={300} />
            <AnimatedStat target={100} suffix="%" label="Donation Transparency" delay={450} />
          </div>
        </div>
      </section>

      <StayConnectedAppSection />
    </div>
  )
}