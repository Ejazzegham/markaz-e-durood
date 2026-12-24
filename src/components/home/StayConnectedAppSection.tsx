'use client'

import { useEffect, useState } from 'react'
import { FaApple, FaGooglePlay, FaFacebook, FaInstagram, FaYoutube, FaWindows, FaMicrosoft } from 'react-icons/fa'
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
    color: '#1877f2',
  },
  {
    name: 'YouTube',
    handle: '@SultanFiazulHassan-Qadri',
    href: 'https://www.youtube.com/@SultanFiazulHassan-Qadri',
    Icon: FaYoutube,
    color: '#e62117',
  },
  {
    name: 'Instagram',
    handle: '@sultanfiazulhassan',
    href: 'https://www.instagram.com/sultanfiazulhassan?igsh=MWtndGNwNjVpYWRoNw%3D%3D',
    Icon: FaInstagram,
    color: '#c13584',
  },
  {
    name: 'X (Twitter)',
    handle: '@haqbahu',
    href: 'https://x.com/haqbahu?t=tLwATs-7Bk9pAF4__IJgTw&s=09',
    Icon: FaSquareXTwitter,
    color: '#000000',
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

  const { playStoreUrl, iosUrl, desktopUrl, msStoreUrl } = links

  const stores = [
    { href: playStoreUrl, Icon: FaGooglePlay, top: 'Get it on', name: 'Google Play' },
    { href: iosUrl, Icon: FaApple, top: 'Download on the', name: 'App Store' },
    { href: desktopUrl, Icon: FaWindows, top: 'Download for', name: 'Windows Desktop' },
    { href: msStoreUrl, Icon: FaMicrosoft, top: 'Get it from', name: 'Microsoft Store' },
  ]

  return (
    <section className="ef-band">
      <style>{CSS}</style>
      <div className="ef-panel">
        <div>
          <h2>Follow Us Online</h2>
          <p>Get our latest posts, pictures, reels and videos.</p>
          <div className="ef-socials">
            {SOCIALS.map(({ name, handle, href, Icon, color }) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                title={handle}
                className="ef-social"
                style={{ '--c': color } as React.CSSProperties}
              >
                <Icon aria-hidden />
                <span>{name}</span>
              </a>
            ))}
          </div>
        </div>

        <i aria-hidden />

        <div>
          <h2>Take Markaz e Durood Wherever You Go</h2>
          <p>Recite, count and share Durood Shareef on the go.</p>
          <div className="ef-stores">
            {stores.map(({ href, Icon, top, name }, i) => {
              const content = (
                <>
                  <Icon aria-hidden />
                  <span>
                    <small>{href ? top : 'Coming soon'}</small>
                    <b>{name}</b>
                  </span>
                </>
              )
              // a missing link shows a dimmed "Coming soon" badge
              return href ? (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ef-store ef-live"
                  style={{ '--i': i } as React.CSSProperties}
                >
                  {content}
                </a>
              ) : (
                <div key={name} aria-disabled="true" className="ef-store ef-off">
                  {content}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

const CSS = `
.ef-band { background: #fbf6e8; padding: 20px 12px; }
.ef-panel { display: grid; grid-template-columns: 1fr 1px 1fr; gap: 30px; max-width: 80rem; margin: 0 auto; padding: 26px 32px; color: #f6efd9; border: 1px solid #d4af37; border-radius: 6px; background: linear-gradient(110deg, #06241a, #0f4a35, #10283f, #06241a) 0 0 / 200% 100%; animation: ef-flow 12s linear infinite; box-shadow: 0 18px 45px rgba(6,40,28,.25); }
.ef-panel > div { min-width: 0; }
.ef-panel > i { background: linear-gradient(transparent, #d4af37, transparent); }
.ef-panel h2 { margin: 0; font-family: var(--font-inter), sans-serif; font-size: 1.35rem; font-weight: 700; line-height: 1.35; color: #d4af37; }
.ef-panel p { margin: 4px 0 16px; font-size: .875rem; color: #d1d5db; }
.ef-socials { display: flex; flex-wrap: wrap; gap: 10px; }
.ef-social { display: flex; align-items: center; gap: 8px; min-height: 46px; padding: 0 16px; font-size: .8125rem; font-weight: 600; border: 1px solid #d4af3799; border-radius: 4px; transition: translate .3s, background-color .3s, box-shadow .3s; animation: ef-in .7s backwards; }
.ef-social:hover, .ef-social:focus-visible { background: var(--c); translate: 0 -4px; box-shadow: 0 10px 22px #0007; }
.ef-social svg, .ef-store svg { width: 18px; height: 18px; flex-shrink: 0; }
@media (min-width: 1100px) { .ef-socials { flex-wrap: nowrap; } .ef-social { flex: 1 1 auto; justify-content: center; padding: 0 10px; white-space: nowrap; } }
.ef-stores { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.ef-store { position: relative; overflow: hidden; display: flex; align-items: center; gap: 10px; min-height: 50px; padding: 6px 14px; border: 1px solid #d4af3766; border-radius: 4px; transition: background-color .3s, border-color .3s; }
.ef-store span { display: grid; line-height: 1.3; min-width: 0; }
.ef-store small { font-size: .6875rem; opacity: .75; }
.ef-store b { font-size: .875rem; font-weight: 600; }
.ef-live:hover, .ef-live:focus-visible { background: #d4af3722; border-color: #f1dfae; }
.ef-live::after { content: ''; position: absolute; top: 0; bottom: 0; left: -60%; width: 40%; background: linear-gradient(100deg, transparent, #fff4, transparent); animation: ef-shine 4s calc(var(--i) * .5s) infinite; }
.ef-off { opacity: .55; border-style: dashed; cursor: not-allowed; }
@keyframes ef-flow { to { background-position: 200% 0; } }
@keyframes ef-shine { 55%, 100% { left: 160%; } }
@keyframes ef-in { from { opacity: 0; translate: 0 14px; } }
@media (max-width: 860px) {
  .ef-panel { grid-template-columns: minmax(0, 1fr); gap: 18px; padding: 24px 18px; border-radius: 6px; }
  .ef-panel > i { height: 1px; background: linear-gradient(90deg, transparent, #d4af37, transparent); }
}
@media (max-width: 400px) { .ef-stores { grid-template-columns: minmax(0, 1fr); } }
@media (prefers-reduced-motion: reduce) { .ef-panel, .ef-social, .ef-live::after { animation: none; } }
`
