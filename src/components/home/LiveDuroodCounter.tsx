'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { FaChevronRight } from 'react-icons/fa'

// Live counter, same look as the mobile app's home screen: coloured
// Arab / Crore / Lakh / Thousands blocks, and every digit rolls like an
// odometer when it changes. Built to stay readable from 0 up to many arab,
// so it never overflows however large the total grows.
const STRIP_COLORS = ['#f5b942', '#fb923c', '#f472b6', '#a78bfa', '#38bdf8', '#2dd4bf', '#4ade80', '#f5b942']
const BLOCK_COLORS = { arab: '#f5b942', crore: '#38bdf8', lakh: '#4ade80', rest: '#ffffff' }

const pad = (n: number, len: number) => String(n).padStart(len, '0')
function splitIndian(n: number) {
  return {
    arab: String(Math.floor(n / 1e9)),
    crore: pad(Math.floor(n / 1e7) % 100, 2),
    lakh: pad(Math.floor(n / 1e5) % 100, 2),
    rest: pad(n % 1e5, 5),
  }
}
function compactTotal(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} Arab`
  if (n >= 1e7) return `${(n / 1e7).toFixed(2)} Cr`
  if (n >= 1e5) return `${(n / 1e5).toFixed(2)} Lakh`
  return n.toLocaleString('en-IN')
}

function RollDigit({ ch, color, animate, wide }: { ch: string; color: string; animate: boolean; wide?: boolean }) {
  return (
    <div
      className={`relative w-[22px] h-[34px] sm:w-8 sm:h-12 ${wide ? 'lg:w-11 lg:h-16' : ''} overflow-hidden flex items-center justify-center border rounded-md`}
      style={{ backgroundColor: `${color}26`, borderColor: `${color}88` }}
    >
      {/* key={ch}: a new digit remounts the span, which replays the roll-in */}
      <span
        key={ch}
        className={`font-extrabold tabular-nums text-xl sm:text-3xl ${wide ? 'lg:text-4xl' : ''} leading-none`}
        style={{ color, animation: animate ? 'ldc-roll 420ms cubic-bezier(.22,1,.36,1)' : undefined }}
      >
        {ch}
      </span>
    </div>
  )
}

function UnitBlock({
  digits, label, color, animate, comma, dim, grow, wide,
}: {
  digits: string
  label: string
  color: string
  animate: boolean
  comma?: boolean
  dim?: boolean
  grow?: number
  wide?: boolean
}) {
  return (
    <div
      className="flex flex-col items-center pt-3 pb-2.5 px-0.5 border border-t-[3px] rounded-lg"
      style={{
        flex: grow ?? 1,
        borderColor: `${color}66`,
        borderTopColor: color,
        backgroundColor: `${color}1a`,
      }}
    >
      <div className="flex items-end gap-[2px] sm:gap-1" style={{ opacity: dim ? 0.45 : 1 }}>
        {digits.split('').map((ch, i) => (
          <span key={i} className="contents">
            {comma && i === 2 && <span className="text-white/60 text-lg font-extrabold -mx-px">,</span>}
            <RollDigit ch={ch} color={color} animate={animate} wide={wide} />
          </span>
        ))}
      </div>
      <span className={`mt-2 text-white/70 text-[10px] sm:text-xs ${wide ? 'lg:text-sm' : ''} tracking-[0.12em]`}>{label}</span>
    </div>
  )
}

export default function LiveDuroodCounter({
  total,
  justAdded,
  tickKey,
  wide = false,
}: {
  total: number | null
  justAdded: number
  tickKey: number
  /** Full-width layout: all four blocks in one row from tablet size up */
  wide?: boolean
}) {
  const [shown, setShown] = useState(0)
  const [intro, setIntro] = useState(true)
  const firstLoad = useRef(true)

  // The first value counts up from 0 once; every later update just rolls
  // the digits that changed.
  useEffect(() => {
    if (total === null) return
    if (!firstLoad.current) {
      setShown(total)
      setIntro(false)
      return
    }
    firstLoad.current = false
    const duration = 1600
    const start = Date.now()
    let raf = 0
    const tick = () => {
      const p = Math.min((Date.now() - start) / duration, 1)
      setShown(Math.round(total * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
      else setIntro(false)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [total])

  const p = splitIndian(shown)
  const animate = !intro

  return (
    <Link
      href="/durood-count"
      aria-label="View live Durood count"
      className="group relative block w-full overflow-hidden rounded-2xl border border-gold-500/50 px-4 sm:px-6 pt-5 pb-4 text-left shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)] transition hover:border-gold-500/80"
      style={{ background: 'linear-gradient(135deg, #0f3a26, #0a2a3a 55%, #2a1740)' }}
    >
      <style>{`
        @keyframes ldc-roll { from { transform: translateY(-120%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        @keyframes ldc-sweep { from { transform: translateX(-50%) } to { transform: translateX(0) } }
      `}</style>

      {/* moving colour strip along the top edge */}
      <div className="absolute top-0 left-0 right-0 h-[3px] overflow-hidden">
        <div
          className="h-full w-[200%]"
          style={{
            backgroundImage: `linear-gradient(90deg, ${STRIP_COLORS.join(',')})`,
            backgroundSize: '50% 100%',
            backgroundRepeat: 'repeat-x',
            animation: 'ldc-sweep 4.5s linear infinite',
          }}
        />
      </div>

      <div className="flex items-center gap-2.5">
        <span className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
          </span>
          <span className="text-[#ff8a8a] text-[10px] font-extrabold tracking-[0.1em]">LIVE</span>
        </span>
        <span className={`flex-1 min-w-0 truncate text-white/70 text-[10px] sm:text-[11px] ${wide ? 'md:text-sm' : ''} uppercase tracking-wider`}>
          Durood Shareef sent worldwide
        </span>
        {justAdded > 0 && (
          <span key={tickKey} className="text-green-400 text-xs font-extrabold animate-fadeIn">
            +{justAdded.toLocaleString('en-IN')}
          </span>
        )}
        <FaChevronRight className="text-[#f5d98a] text-xs transition-transform group-hover:translate-x-1" />
      </div>

      {total === null ? (
        <p className="text-white text-2xl font-extrabold mt-3">—</p>
      ) : (
        <>
          <div className={wide ? 'flex flex-col gap-2 mt-3 md:flex-row md:gap-1.5' : ''}>
            <div className={`flex gap-1.5 ${wide ? 'md:flex-[3]' : 'mt-3'}`}>
              <UnitBlock digits={p.arab} label="ARAB" color={BLOCK_COLORS.arab} animate={animate} dim={p.arab === '0'} wide={wide} />
              <UnitBlock digits={p.crore} label="CRORE" color={BLOCK_COLORS.crore} animate={animate} wide={wide} />
              <UnitBlock digits={p.lakh} label="LAKH" color={BLOCK_COLORS.lakh} animate={animate} wide={wide} />
            </div>
            <div className={`flex gap-1.5 ${wide ? 'md:flex-[2]' : 'mt-2'}`}>
              <UnitBlock digits={p.rest} label="THOUSANDS" color={BLOCK_COLORS.rest} animate={animate} comma wide={wide} />
            </div>
          </div>
          <div className={`flex justify-between mt-3 text-xs ${wide ? 'md:text-sm' : ''}`}>
            <span className="text-white/70">Total</span>
            <span className="text-white font-extrabold tabular-nums">{compactTotal(shown)}</span>
          </div>
        </>
      )}
    </Link>
  )
}
