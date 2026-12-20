'use client'

import { useEffect, useMemo, useRef } from 'react'

/**
 * Premium 99-bead tasbeeh dial.
 * Three sections of 33 glass beads, two gold spacer beads, a jewelled imam
 * bead and a silk tassel that sways. Each tap lights the next bead with a
 * glow, a ripple and a few sparks. Fully controlled: the page owns the count.
 */

const N = 99
const SECTION = 33
const CX = 200
const CY = 200
const R = 176
const GAP = 22
const KINDS = ['emerald', 'amber', 'pearl'] as const
const NS = 'http://www.w3.org/2000/svg'

// [highlight, light, mid, shadow]
const MAT: Record<string, [string, string, string, string]> = {
  emerald: ['#d6ffe8', '#3fd68b', '#0f7a46', '#03281a'],
  amber: ['#fff0b8', '#ffb23a', '#c46a00', '#3c1a00'],
  pearl: ['#ffffff', '#f1f1fa', '#b9b9cf', '#6d6d86'],
  gold: ['#fff8d2', '#f1cf63', '#b88a1e', '#4d3507'],
  off: ['#6f9482', '#2c4d3a', '#12281c', '#06120b'],
  jade: ['#c9ffe6', '#2fbf80', '#0b6b40', '#02200f'],
}

const pos = (i: number): [number, number] => {
  const a = ((90 + GAP / 2 + (i * (360 - GAP)) / (N - 1)) * Math.PI) / 180
  return [CX + R * Math.cos(a), CY + R * Math.sin(a)]
}

// Deterministic random so server and client render the same tassel.
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(n)

interface Props {
  count: number
  onTap: () => void
}

export default function TasbeehDial({ count, onTap }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const fxRef = useRef<SVGGElement>(null)
  const prev = useRef(count)

  const lit = count ? ((count - 1) % N) + 1 : 0
  const laps = Math.floor(count / N)
  const section = lit ? Math.floor((lit - 1) / SECTION) + 1 : 1

  const beads = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        const [x, y] = pos(i)
        return { i, x, y, special: i === 32 || i === 65 }
      }),
    []
  )

  const threads = useMemo(() => {
    const r = seeded(786)
    const cols = ['#fff1b8', '#e9c85a', '#d4af37', '#b8902a', '#f7e3a6']
    return Array.from({ length: 32 }, (_, j) => {
      const t = j / 31
      const x0 = 183 + t * 34
      const x1 = 160 + t * 80 + (r() - 0.5) * 8
      const len = 84 + r() * 16 + (1 - Math.abs(t - 0.5) * 2) * 8
      return {
        x0,
        d: `M${x0} 478C${x0 + (x1 - x0) * 0.1} ${478 + len * 0.35},${x0 + (x1 - x0) * 0.9} ${478 + len * 0.6},${x1} ${478 + len}`,
        color: cols[j % 5],
        w: 1.6 + r(),
        dur: 1800 + r() * 2000,
        delay: -r() * 3000,
      }
    })
  }, [])

  // Gentle idle motion: tassel sways, every thread drifts on its own.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const anims: Animation[] = []
    const ts = svg.querySelector('#td-ts')
    ts && anims.push(ts.animate([{ transform: 'rotate(-1.4deg)' }, { transform: 'rotate(1.4deg)' }], { duration: 3200, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }))
    svg.querySelectorAll<SVGPathElement>('.td-th').forEach((el, k) => {
      const th = threads[k]
      anims.push(el.animate([{ transform: 'rotate(-2deg)' }, { transform: 'rotate(2deg)' }], { duration: th.dur, delay: th.delay, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }))
    })
    const gt = svg.querySelector('#td-gt')
    gt && anims.push(gt.animate([{ opacity: 0.15 }, { opacity: 0.5 }, { opacity: 0.15 }], { duration: 4200, iterations: Infinity }))
    return () => anims.forEach((a) => a.cancel())
  }, [threads])

  // Tap feedback: only when the count went up by exactly one tap.
  useEffect(() => {
    const was = prev.current
    prev.current = count
    const svg = svgRef.current
    const fx = fxRef.current
    if (count !== was + 1 || !svg || !fx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const l = ((count - 1) % N) + 1
    const all = svg.querySelectorAll<SVGCircleElement>('.td-b')
    const bead = all[l - 1]
    if (!bead) return
    const x = +bead.getAttribute('cx')!
    const y = +bead.getAttribute('cy')!

    bead.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.9)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' })

    const ring = document.createElementNS(NS, 'circle')
    ring.setAttribute('cx', String(x))
    ring.setAttribute('cy', String(y))
    ring.setAttribute('r', '8')
    ring.setAttribute('fill', 'none')
    ring.setAttribute('stroke', '#fff6df')
    ring.setAttribute('stroke-width', '2')
    ring.style.transformBox = 'fill-box'
    ring.style.transformOrigin = 'center'
    fx.appendChild(ring)
    ring.animate([{ transform: 'scale(.6)', opacity: 0.9 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => ring.remove()

    const sparkCols = ['#fff6df', '#f7e3a6', '#ffd36b']
    for (let k = 0; k < 7; k++) {
      const s = document.createElementNS(NS, 'circle')
      const a = rnd(0, 6.28)
      const d = rnd(18, 44)
      s.setAttribute('cx', String(x))
      s.setAttribute('cy', String(y))
      s.setAttribute('r', String(rnd(1.2, 2.4)))
      s.setAttribute('fill', sparkCols[k % 3])
      fx.appendChild(s)
      s.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`, opacity: 0 }], { duration: rnd(500, 800), easing: 'ease-out' }).onfinish = () => s.remove()
    }

    svg.querySelector('#td-ts')?.animate(
      [{ transform: 'rotate(7deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(2.5deg)' }, { transform: 'rotate(-1deg)' }, { transform: 'rotate(0)' }],
      { duration: 900, easing: 'ease-out' }
    )
    svg.querySelector('#td-gt')?.animate([{ opacity: 0.9 }, { opacity: 0.3 }], { duration: 500 })
    svg.querySelector('#td-lp')?.animate([{ transform: 'scale(1.012)' }, { transform: 'scale(1)' }], { duration: 260 })

    // Section complete: a wave of light runs along the 33 beads.
    if (l % SECTION === 0) {
      Array.from(all)
        .slice(l - SECTION, l)
        .forEach((b, k) => b.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.6) drop-shadow(0 0 8px #fff)' }, { filter: 'brightness(1)' }], { duration: 520, delay: k * 16 }))
    }
  }, [count])

  const label = fmt(count)
  const size = label.length <= 3 ? 1 : label.length <= 5 ? 0.82 : label.length <= 7 ? 0.64 : label.length <= 9 ? 0.5 : label.length <= 11 ? 0.42 : 0.36

  return (
    <button
      type="button"
      onClick={onTap}
      aria-label="Tap to count"
      className="relative block w-full max-w-[360px] mx-auto rounded-3xl select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-gold-500/70 [-webkit-tap-highlight-color:transparent]"
    >
      <style>{`
        .td-cur{animation:tdPulse 1.5s ease-in-out infinite}
        @keyframes tdPulse{50%{filter:drop-shadow(0 0 12px #fff)}}
        @media (prefers-reduced-motion:reduce){.td-cur{animation:none}.td-pg{transition:none!important}}
      `}</style>
      <span className="sr-only" aria-live="polite">{`${label} counted`}</span>
      <svg ref={svgRef} viewBox="0 0 400 585" className="block w-full h-auto overflow-visible" aria-hidden="true">
        <defs>
          {Object.entries(MAT).map(([k, v]) => (
            <radialGradient key={k} id={`td-m-${k}`} cx=".34" cy=".28" r=".85">
              <stop offset="0" stopColor={v[0]} />
              <stop offset=".25" stopColor={v[1]} />
              <stop offset=".65" stopColor={v[2]} />
              <stop offset="1" stopColor={v[3]} />
            </radialGradient>
          ))}
          <linearGradient id="td-gb" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6b4c14" />
            <stop offset=".3" stopColor="#fff1b8" />
            <stop offset=".55" stopColor="#d4af37" />
            <stop offset="1" stopColor="#5a3f0e" />
          </linearGradient>
          <linearGradient id="td-tx" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fffaf0" />
            <stop offset=".6" stopColor="#f7e3a6" />
            <stop offset="1" stopColor="#d4af37" />
          </linearGradient>
          <radialGradient id="td-gl" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#2f7a4d" stopOpacity=".5" />
            <stop offset="1" stopColor="#2f7a4d" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={CX} cy={CY} r={R - 8} fill="url(#td-gl)" />
        <circle cx={CX} cy={CY} r={R - 26} fill="none" stroke="#d4af37" strokeOpacity=".16" strokeDasharray="2 6" />
        <circle cx={CX} cy={CY} r={R - 44} fill="none" stroke="#d4af37" strokeOpacity=".1" />

        {/* silk string */}
        <path d={`M${beads[0].x} ${beads[0].y}A${R} ${R} 0 1 1 ${beads[N - 1].x} ${beads[N - 1].y}`} fill="none" stroke="#e8d9a5" strokeWidth="1.6" opacity=".7" />
        <path d={`M${beads[0].x} ${beads[0].y}Q${beads[0].x + 6} 372 192 366M${beads[N - 1].x} ${beads[N - 1].y}Q${beads[N - 1].x - 6} 372 208 366`} fill="none" stroke="#e8d9a5" strokeWidth="1.6" opacity=".7" />

        <g id="td-lp" style={{ transformOrigin: '200px 200px', filter: 'drop-shadow(0 3px 3px rgba(0,0,0,.8))' }}>
          {beads.map(({ i, x, y, special }) => {
            const on = i < lit
            const cur = i === lit - 1
            const kind = special ? 'gold' : KINDS[Math.floor(i / SECTION)]
            return (
              <circle
                key={i}
                className={`td-b${cur ? ' td-cur' : ''}`}
                cx={x.toFixed(1)}
                cy={y.toFixed(1)}
                r={cur ? 8.6 : special ? 7 : 5.3}
                fill={`url(#td-m-${on || special ? kind : 'off'})`}
                opacity={special && !on ? 0.6 : 1}
                stroke="rgba(0,0,0,.45)"
                strokeWidth=".7"
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
            )
          })}
        </g>
        <g ref={fxRef} />

        {/* tassel */}
        <g id="td-ts" style={{ transformOrigin: '200px 424px' }}>
          {threads.map((t, k) => (
            <path key={k} className="td-th" d={t.d} fill="none" stroke={t.color} strokeWidth={t.w.toFixed(1)} strokeLinecap="round" opacity=".92" style={{ transformOrigin: `${t.x0}px 478px` }} />
          ))}
          <path d="M193 448Q190 466 183 480H217Q210 466 207 448Z" fill="url(#td-gb)" stroke="#4d3507" strokeWidth=".8" />
          <path d="M191 458H209M188 466H212M185 474H215" stroke="#4d3507" strokeWidth="1.1" opacity=".55" fill="none" />
          <ellipse cx="200" cy="446" rx="8" ry="4" fill="url(#td-gb)" stroke="#4d3507" strokeWidth=".6" />
          <path d="M190 421Q200 427 210 421L205 440Q200 446 195 440Z" fill="url(#td-gb)" stroke="#4d3507" strokeWidth=".7" />
        </g>

        {/* imam bead */}
        <g style={{ filter: 'drop-shadow(0 4px 5px rgba(0,0,0,.8))' }}>
          <ellipse cx="200" cy="392" rx="21" ry="31" fill="url(#td-m-jade)" stroke="#02200f" strokeWidth="1" />
          <ellipse cx="200" cy="392" rx="21" ry="31" fill="none" stroke="#f1cf63" strokeWidth=".8" opacity=".5" strokeDasharray="1 3" />
          <path d="M181 380Q200 387 219 380M179 392Q200 399 221 392M181 404Q200 411 219 404" fill="none" stroke="url(#td-gb)" strokeWidth="2.4" />
          <ellipse cx="200" cy="361" rx="11" ry="4.5" fill="url(#td-gb)" stroke="#4d3507" strokeWidth=".8" />
          <circle cx="200" cy="356" r="3.4" fill="url(#td-m-gold)" />
          <ellipse id="td-gt" cx="192" cy="381" rx="4.5" ry="14" fill="#fff" opacity=".35" transform="rotate(14 192 381)" />
        </g>

        {/* readout */}
        <text
          x="200"
          y="214"
          textAnchor="middle"
          fill="url(#td-tx)"
          style={{ font: '700 92px var(--font-playfair), Georgia, "Times New Roman", serif', fontSize: `${92 * size}px`, fontVariantNumeric: 'lining-nums tabular-nums', filter: 'drop-shadow(0 2px 6px rgba(0,0,0,.75))' }}
        >
          {label}
        </text>
        <text x="200" y="250" textAnchor="middle" fill="#d9c27a" fontSize="15" fontStyle="italic" fontFamily="Georgia, serif">
          {laps > 0 ? `${laps} ${laps > 1 ? 'laps' : 'lap'}  ·  ` : ''}section {section} of 3  ·  {lit}/{N}
        </text>
        {[0, 1, 2].map((s) => (
          <g key={s}>
            <rect x={112 + s * 66} y="266" width="60" height="6" rx="3" fill="#ffffff" fillOpacity=".1" />
            <rect className="td-pg" x={112 + s * 66} y="266" width={Math.max(0, Math.min(1, (lit - s * SECTION) / SECTION)) * 60} height="6" rx="3" fill={`url(#td-m-${KINDS[s]})`} style={{ transition: 'width .3s' }} />
          </g>
        ))}
        <text x="200" y="304" textAnchor="middle" fill="#ffffff" fillOpacity=".4" fontSize="10.5" fontWeight="700" letterSpacing="3.2">
          TAP TO COUNT
        </text>
      </svg>
    </button>
  )
}
