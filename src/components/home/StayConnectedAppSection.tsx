'use client'

import { useEffect, useState } from 'react'
import { FaApple, FaGooglePlay, FaMobileAlt, FaFacebook, FaInstagram, FaYoutube, FaExternalLinkAlt, FaWindows } from 'react-icons/fa'
import { FaSquareXTwitter } from 'react-icons/fa6'

// Homepage section: "Stay Connected" (left) + "Get the App" (right).
// Replaces the old stand-alone DownloadAppSection above the footer.

// Download links are managed from Admin -> App Links. These defaults show
// instantly and are replaced by the saved links once they load.
const DEFAULT_LINKS = {
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.markazedurood.app&pli=1',
  iosUrl: '',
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

  const { playStoreUrl, iosUrl, desktopUrl } = links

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

          <div className="flex flex-wrap gap-4 mt-auto">
            {/* Google Play */}
            {playStoreUrl ? (
              <a
                href={playStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 bg-black hover:bg-gray-900 border border-white/15 hover:border-gold-500/40 rounded-xl px-5 py-3 transition-all"
              >
                <FaGooglePlay className="text-white text-2xl shrink-0" />
                <span className="text-left leading-tight">
                  <span className="block text-[10px] text-gray-300">GET IT ON</span>
                  <span className="block text-lg font-semibold text-white -mt-0.5">Google Play</span>
                </span>
              </a>
            ) : (
              <div
                aria-disabled="true"
                className="relative flex items-center gap-3 bg-black/60 border border-white/10 rounded-xl px-5 py-3 opacity-80 cursor-not-allowed select-none"
              >
                <FaGooglePlay className="text-white text-2xl shrink-0" />
                <span className="text-left leading-tight">
                  <span className="block text-[10px] text-gray-300">Google Play</span>
                  <span className="block text-lg font-semibold text-white -mt-0.5">Coming Soon</span>
                </span>
              </div>
            )}

            {/* iOS App Store */}
            {iosUrl ? (
              <a
                href={iosUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 bg-black hover:bg-gray-900 border border-white/15 hover:border-gold-500/40 rounded-xl px-5 py-3 transition-all"
              >
                <FaApple className="text-white text-3xl shrink-0" />
                <span className="text-left leading-tight">
                  <span className="block text-[10px] text-gray-300">Download on the</span>
                  <span className="block text-lg font-semibold text-white -mt-0.5">App Store</span>
                </span>
              </a>
            ) : (
              <div
                aria-disabled="true"
                className="relative flex items-center gap-3 bg-black/60 border border-white/10 rounded-xl px-5 py-3 opacity-80 cursor-not-allowed select-none"
              >
                <FaApple className="text-white text-3xl shrink-0" />
                <span className="text-left leading-tight">
                  <span className="block text-[10px] text-gray-300">iOS App Store</span>
                  <span className="block text-lg font-semibold text-white -mt-0.5">Coming Soon</span>
                </span>
              </div>
            )}

            {/* Desktop software (Windows) */}
            {desktopUrl && (
              <a
                href={desktopUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 bg-black hover:bg-gray-900 border border-white/15 hover:border-gold-500/40 rounded-xl px-5 py-3 transition-all"
              >
                <FaWindows className="text-white text-2xl shrink-0" />
                <span className="text-left leading-tight">
                  <span className="block text-[10px] text-gray-300">DOWNLOAD FOR</span>
                  <span className="block text-lg font-semibold text-white -mt-0.5">Windows Desktop</span>
                </span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
