'use client'

import { useEffect, useState } from 'react'
import { FaApple, FaGooglePlay, FaMobileAlt, FaFacebook, FaInstagram, FaYoutube, FaExternalLinkAlt, FaWindows, FaMicrosoft } from 'react-icons/fa'
import { FaSquareXTwitter } from 'react-icons/fa6'

// Homepage section: "Stay Connected" (left) + "Get the App" (right).
// Replaces the old stand-alone DownloadAppSection above the footer.

// Download links are managed from Admin -> App Links. These defaults show
// instantly and are replaced by the saved links once they load.
const DEFAULT_LINKS = {
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.markazedurood.app&pli=1',
  iosUrl: '',
  msStoreUrl: '',
  desktopUrl:
    'https://github.com/Ejazzegham/markaz-e-durood/releases/download/v1.0.0/Markaz.e.Durood.Setup.1.0.0.exe',
}

const SOCIALS = [
  {
    name: 'Facebook',
    handle: 'Sultan Fiaz ul Hassan Qadri',
    href: 'https://www.facebook.com/sultanfiazulhassan?mibextid=LQQJ4d',
    Icon: FaFacebook,
    color: 'text-blue-500',
  },
  {
    name: 'YouTube',
    handle: '@SultanFiazulHassan-Qadri',
    href: 'https://www.youtube.com/@SultanFiazulHassan-Qadri',
    Icon: FaYoutube,
    color: 'text-red-500',
  },
  {
    name: 'Instagram',
    handle: '@sultanfiazulhassan',
    href: 'https://www.instagram.com/sultanfiazulhassan?igsh=MWtndGNwNjVpYWRoNw%3D%3D',
    Icon: FaInstagram,
    color: 'text-pink-400',
  },
  {
    name: 'X (Twitter)',
    handle: '@haqbahu',
    href: 'https://x.com/haqbahu?t=tLwATs-7Bk9pAF4__IJgTw&s=09',
    Icon: FaSquareXTwitter,
    color: 'text-white',
  },
]


// One store/download button. All four share the same size; a missing link
// turns it into a dimmed, non-clickable "Coming Soon" badge.
function StoreButton({
  href,
  Icon,
  top,
  name,
  color,
}: {
  href: string
  Icon: React.ComponentType<{ className?: string }>
  top: string
  name: string
  color: string
}) {
  const base =
    'flex items-center gap-3 w-full h-[68px] rounded-xl border bg-gradient-to-br px-4 text-white transition-all ' +
    color

  const content = (
    <>
      <Icon className="text-white text-2xl shrink-0" />
      <span className="text-left leading-tight min-w-0">
        <span className="block text-[10px] text-white/80 uppercase tracking-wide">
          {href ? top : 'Coming Soon'}
        </span>
        <span className="block text-base font-semibold truncate">{name}</span>
      </span>
    </>
  )

  if (!href) {
    return (
      <div aria-disabled="true" className={`${base} opacity-50 cursor-not-allowed select-none`}>
        {content}
      </div>
    )
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${base} hover:-translate-y-0.5 hover:shadow-lg`}
    >
      {content}
    </a>
  )
}

export default function StayConnectedAppSection() {
  const [links, setLinks] = useState(DEFAULT_LINKS)

  useEffect(() => {
    let cancelled = false
    fetch('/api/app-links')
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data?.links) setLinks({ ...DEFAULT_LINKS, ...data.links })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const { playStoreUrl, iosUrl, desktopUrl, msStoreUrl } = links

  return (
    <section className="relative py-16 sm:py-20 px-4 sm:px-6 lg:px-10 overflow-hidden bg-gradient-to-b from-green-950 via-green-900 to-green-950">
      <div className="absolute top-[-15%] left-[-10%] w-[500px] h-[500px] bg-gold-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[500px] h-[500px] bg-gold-500/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto grid lg:grid-cols-2 gap-6 lg:gap-8">
        {/* ---------------- Stay Connected (left) ---------------- */}
        <div className="relative rounded-3xl border border-gold-500/20 bg-gradient-to-b from-white/[0.05] to-black/40 backdrop-blur-xl p-6 sm:p-8 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] flex flex-col">
          <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />

          <div className="inline-flex self-start items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/10 border border-gold-500/20 mb-5">
            <span className="text-gold-400 text-xs font-medium tracking-wider">STAY CONNECTED</span>
          </div>

          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
            Follow Us <span className="text-gold-500">Online</span>
          </h2>
          <p className="text-gray-300 text-sm sm:text-base mb-6">
            Get our latest posts, pictures, reels and videos on your favourite platform.
          </p>

          <div className="grid sm:grid-cols-2 gap-3 mt-auto">
            {SOCIALS.map(({ name, handle, href, Icon, color }) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] hover:border-gold-500/40 px-4 py-3 transition-all"
              >
                <Icon className={`${color} text-2xl shrink-0`} />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-white text-sm font-semibold">{name}</span>
                  <span className="block text-gray-400 text-[11px] truncate">{handle}</span>
                </span>
                <FaExternalLinkAlt className="text-gray-500 group-hover:text-gold-500 text-[10px] shrink-0" />
              </a>
            ))}
          </div>
        </div>

        {/* ---------------- Get the App (right) ---------------- */}
        <div className="relative rounded-3xl border border-gold-500/20 bg-gradient-to-b from-white/[0.05] to-black/40 backdrop-blur-xl p-6 sm:p-8 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] flex flex-col">
          <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />

          <div className="inline-flex self-start items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/10 border border-gold-500/20 mb-5">
            <FaMobileAlt className="text-gold-500 text-xs" />
            <span className="text-gold-500 text-xs font-medium tracking-wider">GET THE APP</span>
          </div>

          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
            Take Markaz e Durood <span className="text-gold-500">Wherever You Go</span>
          </h2>
          <p className="text-gray-300 text-sm sm:text-base mb-6">
            Recite, count and share Durood Shareef on the go with our mobile app.
          </p>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 mt-auto">
            <StoreButton
              href={playStoreUrl}
              Icon={FaGooglePlay}
              top="GET IT ON"
              name="Google Play"
              color="from-emerald-600 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 border-emerald-400/40"
            />
            <StoreButton
              href={iosUrl}
              Icon={FaApple}
              top="Download on the"
              name="App Store"
              color="from-sky-600 to-blue-800 hover:from-sky-500 hover:to-blue-700 border-sky-400/40"
            />
            <StoreButton
              href={desktopUrl}
              Icon={FaWindows}
              top="DOWNLOAD FOR"
              name="Windows Desktop"
              color="from-violet-600 to-purple-800 hover:from-violet-500 hover:to-purple-700 border-violet-400/40"
            />
            <StoreButton
              href={msStoreUrl}
              Icon={FaMicrosoft}
              top="GET IT FROM"
              name="Microsoft Store"
              color="from-orange-500 to-red-700 hover:from-orange-400 hover:to-red-600 border-orange-400/40"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
