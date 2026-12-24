'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { BookOpenText, Feather, Headphones, HelpCircle, Mic2, Video } from 'lucide-react'

const ITEMS = [
  { Icon: Mic2, title: 'Naat Shareef', desc: 'Watch Beautiful Video Naat Collections and Sufi Kalam.', link: '/resources/naat', from: '#ff2d78', to: '#6a0f4a', line: '#ff6aa0' },
  { Icon: Headphones, title: 'Audio Library', desc: 'Listen to Durood recitations, Naats and Islamic audio content.', link: '/resources/audio', from: '#1fa2ff', to: '#1b2a8f', line: '#5cbcff' },
  { Icon: BookOpenText, title: 'Books & PDFs', desc: 'Access Islamic books and downloadable resources.', link: '/resources/books', from: '#ffa318', to: '#8a3a06', line: '#ffc15c' },
  { Icon: Video, title: 'Bayan', desc: 'Watch Spiritual, Heart-touching and Life Changing Bayan.', link: '/resources/bayan', from: '#9b5cff', to: '#35107a', line: '#b98cff' },
  { Icon: Feather, title: 'Articles & Insights', desc: 'Explore inspiring articles, research and Islamic knowledge.', link: '/blog', from: '#12d6a8', to: '#05505e', line: '#4fe6c0' },
  { Icon: HelpCircle, title: 'Ask & Learn', desc: 'Submit your questions and receive authentic Islamic guidance.', link: '/resources/ask', from: '#ff5a36', to: '#86101f', line: '#ff8a70' },
]

const BUS = 45 // height of the main horizontal bar

export default function ExploreCollections() {
  const grid = useRef<HTMLDivElement>(null)
  const [points, setPoints] = useState<{ x: number; y: number }[]>([])
  const [still, setStill] = useState(true)

  // Measure where each card starts, so the lines always meet the cards
  useEffect(() => {
    const el = grid.current
    if (!el) return
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    const measure = () =>
      setPoints(
        Array.from(el.querySelectorAll<HTMLElement>('.xc-card')).map((c) => ({
          x: c.offsetLeft + c.offsetWidth / 2,
          y: c.offsetTop,
        }))
      )
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    return () => observer.disconnect()
  }, [])

  const first = points[0]
  const last = points[points.length - 1]

  return (
    <section className="px-4 py-20">
      <style>{CSS}</style>
      <h2 className="text-gold-500 text-4xl md:text-5xl font-bold text-center" style={{ marginBottom: 0 }}>
        Explore Our Collections
      </h2>

      <div ref={grid} className="xc-grid">
        {ITEMS.map(({ Icon, title, desc, link, from, to }, i) => (
          <Link
            key={link}
            href={link}
            className="xc-card"
            style={{ '--c': from, '--d': to, '--i': i } as React.CSSProperties}
          >
            <span className="xc-icon">
              <Icon size={36} strokeWidth={1.15} aria-hidden />
            </span>
            <h3>{title}</h3>
            <p>{desc}</p>
            <b>Explore →</b>
          </Link>
        ))}

        {first && last && (
          <svg className="xc-lines" aria-hidden>
            <path d={`M${(first.x + last.x) / 2},0 V${BUS} M${first.x},${BUS} H${last.x}`} stroke="#e3bd45" />
            {points.map(({ x, y }, i) => (
              <g key={i} stroke={ITEMS[i].line}>
                <path d={`M${x},${BUS} V${y}`} />
                <rect x={x - 5} y={BUS - 5} width="10" height="10" transform={`rotate(45 ${x} ${BUS})`} fill="#06281c" />
                <rect x={x - 4} y={y - 4} width="8" height="8" fill={ITEMS[i].line} />
                {!still && (
                  <circle r="3" fill="#fff6d0" stroke="none">
                    <animateMotion dur="2.8s" begin={`${i * 0.3}s`} repeatCount="indefinite" path={`M${x},${BUS} V${y}`} />
                  </circle>
                )}
              </g>
            ))}
            <circle cx={(first.x + last.x) / 2} cy={BUS} r="7" fill="#e3bd45" />
          </svg>
        )}
      </div>
    </section>
  )
}

const CSS = `
.xc-grid { position: relative; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); align-items: start; gap: 30px; max-width: 1500px; margin: 0 auto; padding-top: 95px; }
.xc-card { position: relative; z-index: 1; overflow: hidden; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; min-height: 345px; padding: 24px 14px 22px; color: #fff; border-radius: 16px; border: 1px solid #fff5;
  background: radial-gradient(circle at 50% 0, #fff6, transparent 45%), linear-gradient(160deg, var(--c), var(--d) 85%);
  box-shadow: 0 18px 40px color-mix(in srgb, var(--c), transparent 65%), inset 0 1px 0 #fff6;
  animation: xc-in .9s calc(var(--i) * .13s) cubic-bezier(.2,.9,.25,1) backwards; transition: translate .35s, border-color .35s; }
.xc-card:nth-child(even) { margin-top: 150px; }
.xc-card:hover, .xc-card:focus-visible { translate: 0 -14px; border-color: #e3bd45; }
.xc-card::after { content: ''; position: absolute; top: 0; bottom: 0; left: -80%; width: 50%; background: linear-gradient(100deg, transparent, #fff4, transparent); animation: xc-shine 4s calc(var(--i) * .4s) infinite; }
.xc-card > * { position: relative; z-index: 1; }
.xc-icon { display: grid; place-items: center; width: 80px; height: 80px; flex-shrink: 0; border-radius: 50%; background: #0003; color: #fff1c4; border: 1px solid #f1dfaecc; box-shadow: 0 0 0 6px #ffffff0d, 0 0 0 7px #f1dfae55; }
.xc-card h3 { margin: 8px 0 0; font-size: 1.15rem; font-weight: 700; line-height: 1.3; text-shadow: 0 1px 4px #0008; }
.xc-card p { margin: 0; font-size: .875rem; line-height: 1.6; text-shadow: 0 1px 4px #0008; }
.xc-card b { margin-top: auto; font-size: .875rem; color: #fff1b0; }
.xc-lines { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; fill: none; }
.xc-lines path { stroke-width: 3; }
.xc-lines rect { stroke-width: 2; }
@keyframes xc-in { from { opacity: 0; scale: .3; } }
@keyframes xc-shine { 55%, 100% { left: 170%; } }
@media (max-width: 1000px) {
  .xc-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; padding-top: 30px; }
  .xc-lines { display: none; }
}
@media (max-width: 620px) {
  .xc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .xc-card { min-height: 315px; padding: 18px 10px; }
  .xc-card:nth-child(even) { margin-top: 40px; }
}
@media (prefers-reduced-motion: reduce) {
  .xc-card, .xc-card::after { animation: none; }
}
`
