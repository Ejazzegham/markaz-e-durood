'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
} from 'recharts'
import {
  FaCrown,
  FaChartBar,
  FaChartPie,
  FaCalendarDay,
  FaCalendarWeek,
  FaCalendarAlt,
  FaUserCircle,
} from 'react-icons/fa'
import CategoryDropdown from './CategoryDropdown'
import { DUROOD_CATEGORIES } from '@/constants/duroodCategories'

interface LeaderEntry {
  name: string
  count: number
}

interface LeaderboardData {
  today: LeaderEntry[]
  weekly: LeaderEntry[]
  monthly: LeaderEntry[]
}

type RangeKey = 'today' | 'weekly' | 'monthly'

const RANGE_TABS: { key: RangeKey; label: string; icon: React.ReactNode }[] = [
  { key: 'today', label: 'Today', icon: <FaCalendarDay /> },
  { key: 'weekly', label: 'This Week', icon: <FaCalendarWeek /> },
  { key: 'monthly', label: 'This Month', icon: <FaCalendarAlt /> },
]

// One colour per sender. The same colour follows a person through the
// podium, the bar chart, the donut and the rank list so they can be matched
// at a glance. Each entry is [light, dark] for gradients.
const PALETTE: [string, string][] = [
  ['#FFE27A', '#E0A800'], // gold
  ['#6EE7B7', '#059669'], // emerald
  ['#7DD3FC', '#0284C7'], // sky
  ['#C4B5FD', '#7C3AED'], // violet
  ['#FDA4AF', '#E11D48'], // rose
  ['#FDBA74', '#EA580C'], // orange
  ['#5EEAD4', '#0D9488'], // teal
  ['#F0ABFC', '#C026D3'], // fuchsia
  ['#BEF264', '#65A30D'], // lime
  ['#93C5FD', '#2563EB'], // blue
]
const OTHERS_COLOR = '#475569'

const colorOf = (i: number) => PALETTE[i % PALETTE.length]

function formatNumber(n: number) {
  return new Intl.NumberFormat('en-US').format(n || 0)
}

function initials(name: string) {
  return (
    name
      .split(' ')
      .filter((w) => w && w !== '·')
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || '?'
  )
}

function shorten(name: string, max: number) {
  return name.length > max ? name.slice(0, max - 1).trimEnd() + '…' : name
}

/** Counts up from 0 to `value` — skipped when the visitor prefers reduced motion. */
function CountUp({ value, instant }: { value: number; instant?: boolean }) {
  const [shown, setShown] = useState(instant ? value : 0)
  const raf = useRef<number>()

  useEffect(() => {
    if (instant) {
      setShown(value)
      return
    }
    const start = performance.now()
    const duration = 1200
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      setShown(Math.round(value * eased))
      if (t < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current)
    }
  }, [value, instant])

  return <>{formatNumber(shown)}</>
}

function ChartTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null
  const p = payload[0].payload
  return (
    <div className="bg-[#0a120e] border border-white/15 rounded-lg px-3 py-2 shadow-2xl">
      <p className="text-white text-xs font-semibold mb-0.5">{p.name}</p>
      <p className="text-sm font-bold tabular-nums" style={{ color: p.color }}>
        {formatNumber(p.count)}
      </p>
    </div>
  )
}

function YTick({ x, y, payload }: any) {
  return (
    <text
      x={x - 8}
      y={y}
      dy={4}
      textAnchor="end"
      fill="#d1d5db"
      fontSize={12}
    >
      {shorten(String(payload.value), 16)}
    </text>
  )
}

export default function TopSendersLeaderboard() {
  const [data, setData] = useState<LeaderboardData | null>(null)
  const [range, setRange] = useState<RangeKey>('today')
  const [category, setCategory] = useState('Durood')
  const [custom, setCustom] = useState<string[]>([])
  const options = Array.from(new Set<string>(['Durood', ...DUROOD_CATEGORIES, ...custom]))
  const reduceMotion = !!useReducedMotion()
  const animate = !reduceMotion

  useEffect(() => {
    let active = true // ignore a late reply for a previously chosen category
    setData(null)
    const load = () => {
      fetch(`/api/durood/stats?category=${encodeURIComponent(category)}`, { cache: 'no-store' })
        .then((res) => res.json())
        .then((json) => {
          if (active && json?.leaderboard) {
            setCustom(
              (json.categories || [])
                .map((c: { type: string }) => c.type)
                .filter((t: string) => t !== 'General')
            )
            setData({
              today: json.leaderboard.today || [],
              weekly: json.leaderboard.weekly || [],
              monthly: json.leaderboard.monthly || [],
            })
          }
        })
        .catch(() => {})
    }
    load()
    const interval = setInterval(() => {
      if (!document.hidden) load()
    }, 10000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [category])

  const list = useMemo(() => (data ? data[range] : []), [data, range])
  const top3 = list.slice(0, 3)
  const rest = list.slice(3, 10)
  const maxCount = list[0]?.count || 1

  const barData = useMemo(
    () =>
      list.slice(0, 6).map((s, i) => ({
        name: s.name,
        count: s.count,
        color: colorOf(i)[1],
        idx: i,
      })),
    [list]
  )

  const total = useMemo(() => list.reduce((sum, s) => sum + s.count, 0), [list])

  // Donut: top 5 + everyone else grouped together
  const pieData = useMemo(() => {
    const top = list.slice(0, 5).map((s, i) => ({
      name: s.name,
      count: s.count,
      color: colorOf(i)[1],
      idx: i,
    }))
    const othersCount = list.slice(5).reduce((sum, s) => sum + s.count, 0)
    if (othersCount > 0) {
      top.push({ name: 'Others', count: othersCount, color: OTHERS_COLOR, idx: -1 })
    }
    return top
  }, [list])

  return (
    <section
      className="ls-frame relative overflow-hidden py-6 px-4"
      style={{ background: 'linear-gradient(to bottom, #071018, #02070d)' }}
    >
      <style>{`
        @property --ls-angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
        @keyframes ls-border { to { --ls-angle: 360deg; } }
        .ls-frame::before { content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 2px; z-index: 20; pointer-events: none;
          background: conic-gradient(from var(--ls-angle), rgba(212,175,55,.4), #d4af37 20%, #fff3bd 25%, #d4af37 30%, rgba(212,175,55,.4) 50%, #d4af37 70%, #fff3bd 75%, #d4af37 80%, rgba(212,175,55,.4));
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude;
          animation: ls-border 6s linear infinite; }
        .ls-frame::after { content: ''; position: absolute; inset: 7px; border: 1px solid rgba(212,175,55,.2); border-radius: 6px; pointer-events: none; }
        .ls-frame h2 { margin-bottom: .25rem; }
        .ls-frame h2::after { content: none !important; }
        @media (prefers-reduced-motion: reduce) { .ls-frame::before { animation: none; } }
        @keyframes ls-spin { to { transform: rotate(360deg); } }
        @keyframes ls-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes ls-drift { 0%,100% { transform: translate(0,0); } 50% { transform: translate(30px,-20px); } }
        .ls-halo { animation: ls-spin 6s linear infinite; }
        .ls-crown { animation: ls-float 2.4s ease-in-out infinite; }
        .ls-orb { animation: ls-drift 14s ease-in-out infinite; }
        @keyframes ls-shine { to { background-position: -200% center; } }
        @keyframes ls-rise { 0% { transform: translateY(0) scale(.6); opacity: 0; } 20% { opacity: .9; } 100% { transform: translateY(-420px) scale(1); opacity: 0; } }
        @keyframes ls-sweep { 0%,60% { transform: translateX(-120%) skewX(-20deg); } 100% { transform: translateX(320%) skewX(-20deg); } }
        .ls-title { background: linear-gradient(90deg,#d4af37 20%,#fff6c2 40%,#d4af37 60%) 0 center / 200% auto; -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: ls-shine 5s linear infinite; }
        .ls-spark { animation: ls-rise 9s ease-in infinite; opacity: 0; }
        .ls-card { position: relative; transition: border-color .3s, box-shadow .3s; }
        .ls-card:hover { border-color: rgba(212,175,55,.45); box-shadow: 0 18px 45px rgba(0,0,0,.3), 0 0 30px rgba(212,175,55,.12); }
        .ls-card::after { content: ''; position: absolute; inset: 0 auto 0 0; width: 30%; pointer-events: none; background: linear-gradient(90deg,transparent,rgba(255,255,255,.06),transparent); transform: translateX(-120%); animation: ls-sweep 7s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ls-halo, .ls-crown, .ls-orb, .ls-title, .ls-spark, .ls-card::after { animation: none; }
        }
      `}</style>

      {/* Soft colour glows behind the cards */}
      <div
        aria-hidden
        className="ls-orb pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full opacity-25 blur-3xl"
        style={{ background: '#7C3AED' }}
      />
      <div
        aria-hidden
        className="ls-orb pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full opacity-20 blur-3xl"
        style={{ background: '#059669', animationDelay: '-7s' }}
      />

      {/* Gold sparks drifting up */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            className="ls-spark absolute bottom-0 h-1.5 w-1.5 rounded-full bg-[#ffe27a] shadow-[0_0_10px_#ffe27a]"
            style={{ left: `${(i * 53) % 100}%`, animationDelay: `${(i * 1.7) % 9}s` }}
          />
        ))}
      </div>

      <div className="relative max-w-[92rem] mx-auto">
        {/* Heading */}
        <div className="text-center mb-4">
          <h2 className="text-gold-500 text-3xl font-bold">
            <span className="ls-title">Top {category} Senders</span>
          </h2>
          <p className="text-gray-400 text-sm">
            Honouring those sending the most blessings upon the Prophet ﷺ
          </p>
        </div>

        <div className="relative z-30 flex flex-col sm:flex-row items-center justify-center gap-3 mb-5">
        {/* Category dropdown */}
        <div className="flex w-full sm:w-72 justify-center">
          <CategoryDropdown value={category} options={options} onChange={setCategory} />
        </div>

        {/* Range tabs */}
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1 bg-[#08291c] border border-gold-500/50 rounded-2xl p-1">
            {RANGE_TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setRange(t.key)}
                className={`relative flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-300 ${
                  range === t.key
                    ? 'text-green-950'
                    : 'text-gray-400 hover:text-gold-400'
                }`}
              >
                {range === t.key && (
                  <motion.span
                    layoutId="ls-tab"
                    className="absolute inset-0 rounded-xl bg-gold-500 shadow-lg shadow-gold-500/30"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative text-xs">{t.icon}</span>
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        </div>

        {!data ? (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="h-[560px] bg-white/[0.03] border border-white/10 rounded-2xl animate-pulse" />
            <div className="h-[560px] bg-white/[0.03] border border-white/10 rounded-2xl animate-pulse" />
          </div>
        ) : list.length === 0 ? (
          <div className="text-center py-16 border border-white/10 rounded-2xl bg-white/[0.02]">
            <FaUserCircle className="text-gold-500/30 text-5xl mx-auto mb-4" />
            <p className="text-gray-400">
              No submissions in this period yet — be the first to top the board!
            </p>
          </div>
        ) : (
          /* Two equal columns, both cards stretch to the same height */
          <motion.div
            key={`${category}-${range}`}
            initial={animate ? { opacity: 0, y: 30, scale: 0.98 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="grid lg:grid-cols-2 gap-6 items-stretch"
          >
            {/* ───────── LEFT: podium + ranks ───────── */}
            <div className="ls-card flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
              {/* Podium */}
              <div
                className="px-4 pt-10 pb-6"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(124,58,237,0.14) 0%, rgba(5,150,105,0.06) 70%, transparent 100%)',
                }}
              >
                <div className="grid grid-cols-3 gap-2 items-end">
                  {[1, 0, 2].map((idx, col) => {
                    const s = top3[idx]
                    if (!s) return <div key={idx} />
                    const [light, dark] = colorOf(idx)
                    const first = idx === 0
                    const size = first ? 'w-20 h-20 sm:w-24 sm:h-24' : 'w-14 h-14 sm:w-[68px] sm:h-[68px]'
                    return (
                      <motion.div
                        key={idx}
                        initial={animate ? { opacity: 0, y: 40 } : false}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.15 + col * 0.12, ease: [0.22, 1, 0.36, 1] }}
                        className="flex flex-col items-center text-center"
                      >
                        {first && (
                          <FaCrown
                            className="ls-crown mb-1 text-xl sm:text-2xl drop-shadow-[0_0_8px_rgba(255,226,122,0.8)]"
                            style={{ color: light }}
                          />
                        )}
                        <div className={`relative ${size} mb-3`}>
                          {/* rotating halo */}
                          <span
                            aria-hidden
                            className="ls-halo absolute -inset-1 rounded-full opacity-90"
                            style={{
                              background: `conic-gradient(from 0deg, ${light}, ${dark}, transparent 55%, ${light})`,
                              filter: first ? 'blur(1px)' : 'none',
                            }}
                          />
                          <span
                            className="absolute inset-0 rounded-full flex items-center justify-center font-bold text-green-950 text-lg sm:text-xl shadow-xl"
                            style={{ background: `linear-gradient(135deg, ${light}, ${dark})` }}
                          >
                            {initials(s.name)}
                          </span>
                          <span
                            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white border-2 border-[#071018]"
                            style={{ background: dark }}
                          >
                            {idx + 1}
                          </span>
                        </div>
                        <p className="text-white text-xs sm:text-sm font-semibold truncate w-full px-1" title={s.name}>
                          {s.name}
                        </p>
                        <p className="text-xs sm:text-sm tabular-nums font-bold mt-0.5" style={{ color: light }}>
                          <CountUp value={s.count} instant={!animate} />
                        </p>
                        {/* podium step */}
                        <motion.div
                          initial={animate ? { height: 0 } : false}
                          animate={{ height: first ? 56 : idx === 1 ? 38 : 26 }}
                          transition={{ duration: 0.9, delay: 0.3 + col * 0.12, ease: 'easeOut' }}
                          className="mt-3 w-full rounded-t-lg"
                          style={{
                            background: `linear-gradient(180deg, ${dark}cc, ${dark}22)`,
                            borderTop: `2px solid ${light}`,
                          }}
                        />
                      </motion.div>
                    )
                  })}
                </div>
              </div>

              {/* Ranks 4–10 fill the remaining height */}
              {rest.length > 0 && (
                <div className="flex-1 flex flex-col divide-y divide-white/5 border-t border-white/10">
                  {rest.map((s, i) => {
                    const rank = i + 4
                    const [light, dark] = colorOf(rank - 1)
                    // sqrt scale so small totals stay visible next to a huge leader
                    const pct = Math.max(Math.sqrt(s.count / maxCount) * 100, 3)
                    return (
                      <div
                        key={i}
                        className="flex-1 min-h-[48px] flex items-center gap-3 px-4 py-2 hover:bg-white/[0.04] transition-colors"
                      >
                        <span
                          className="w-7 h-7 flex items-center justify-center rounded-full text-[11px] font-bold flex-shrink-0 text-green-950"
                          style={{ background: `linear-gradient(135deg, ${light}, ${dark})` }}
                        >
                          {rank}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-gray-100 text-sm truncate" title={s.name}>
                              {s.name}
                            </span>
                            <span className="text-sm tabular-nums font-semibold flex-shrink-0" style={{ color: light }}>
                              {formatNumber(s.count)}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 rounded-full bg-white/5 overflow-hidden">
                            <motion.div
                              initial={animate ? { width: 0 } : false}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 1, delay: 0.5 + i * 0.08, ease: 'easeOut' }}
                              className="h-full rounded-full"
                              style={{ background: `linear-gradient(90deg, ${dark}, ${light})` }}
                            />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* ───────── RIGHT: bar chart + donut ───────── */}
            <div className="ls-card flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
              <h3 className="text-white font-semibold flex items-center gap-2 mb-4">
                <FaChartBar className="text-gold-500" /> {category} — Top Contributors
              </h3>

              <div style={{ height: Math.max(barData.length * 44, 176) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barData}
                    layout="vertical"
                    margin={{ left: 0, right: 48, top: 0, bottom: 0 }}
                    barCategoryGap={12}
                  >
                    <defs>
                      {PALETTE.map(([light, dark], i) => (
                        <linearGradient key={i} id={`ls-bar-${i}`} x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor={dark} />
                          <stop offset="100%" stopColor={light} />
                        </linearGradient>
                      ))}
                    </defs>
                    {/* sqrt scale keeps small senders visible next to a very large one */}
                    <XAxis type="number" hide scale="sqrt" domain={[0, 'dataMax']} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tickLine={false}
                      axisLine={false}
                      tick={<YTick />}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                    <Bar
                      dataKey="count"
                      radius={[0, 4, 4, 0]}
                      maxBarSize={22}
                      minPointSize={6}
                      isAnimationActive={animate}
                      animationDuration={1400}
                      animationEasing="ease-out"
                      label={{
                        position: 'right',
                        formatter: (v: number) => formatNumber(v),
                        fill: '#e5e7eb',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {barData.map((d) => (
                        <Cell key={d.idx} fill={`url(#ls-bar-${d.idx % PALETTE.length})`} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Donut */}
              <div className="mt-5 pt-5 border-t border-white/10 flex-1 flex flex-col">
                <h3 className="text-white font-semibold flex items-center gap-2 mb-2">
                  <FaChartPie className="text-gold-500" /> Share of Total
                </h3>
                <div className="flex-1 flex flex-col sm:flex-row items-center gap-4 sm:gap-6 min-h-[190px]">
                  <div className="relative w-44 h-44 sm:w-48 sm:h-48 flex-shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="count"
                          nameKey="name"
                          innerRadius="62%"
                          outerRadius="96%"
                          paddingAngle={pieData.length > 1 ? 3 : 0}
                          cornerRadius={2}
                          startAngle={90}
                          endAngle={-270}
                          stroke="none"
                          isAnimationActive={animate}
                          animationDuration={1500}
                          animationEasing="ease-out"
                        >
                          {pieData.map((d, i) => (
                            <Cell key={i} fill={d.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-white text-xl font-bold tabular-nums leading-none">
                        <CountUp value={total} instant={!animate} />
                      </span>
                      <span className="text-gray-400 text-[11px] mt-1">{category} total</span>
                    </div>
                  </div>

                  <ul className="w-full min-w-0 space-y-2">
                    {pieData.map((d, i) => {
                      const pct = total ? (d.count / total) * 100 : 0
                      return (
                        <li key={i} className="flex items-center gap-2 text-sm">
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ background: d.color }}
                          />
                          <span className="text-gray-300 truncate flex-1" title={d.name}>
                            {d.name}
                          </span>
                          <span className="text-gray-100 tabular-nums font-semibold flex-shrink-0">
                            {pct < 1 ? '<1' : Math.round(pct)}%
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
