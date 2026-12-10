'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts'
import {
  FaHeart,
  FaMosque,
  FaChartLine,
  FaCrown,
  FaUserFriends,
  FaCalendarDay,
  FaCalendarWeek,
  FaCalendarAlt,
  FaPaperPlane,
  FaSpinner,
  FaClock,
  FaPlus,
  FaRedo,
  FaCalendarCheck,
  FaCheckCircle
} from 'react-icons/fa'
import { DUROOD_CATEGORIES, DUROOD_CATEGORY_OTHER, canonicalDuroodCategory } from '@/constants/duroodCategories'

// Same palette the mobile app uses — colours are handed out by rank, so the
// biggest category is gold, the next blue, then green, and so on.
const CAT_COLORS = ['#f5b942', '#38bdf8', '#4ade80', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#f87171', '#facc15', '#60a5fa']

// Colours of the stat cards and the "Durood sent" bars — same as the app.
const STAT_COLORS = { total: '#f5b942', today: '#4ade80', week: '#38bdf8', month: '#a78bfa', year: '#fb923c' }
const RAINBOW = ['#f5b942', '#fb923c', '#f472b6', '#a78bfa', '#38bdf8', '#2dd4bf', '#4ade80']

// A traditional tasbeeh loop is 33 beads: the ring lights up fully every 33
// counts, then starts again, like sliding a strand of prayer beads.
const BEAD_COUNT = 33
const RING_SIZE = 260
const BEAD_ORBIT_RADIUS = RING_SIZE / 2 - 30
const MAX_DUROOD = 10000000 // 1 crore per send — keep in sync with /api/durood/submit
const QUICK_COUNTS: { value: number; label: string }[] = [
  { value: 1, label: '1' },
  { value: 10, label: '10' },
  { value: 33, label: '33' },
  { value: 100, label: '100' },
  { value: 1000, label: '1,000' },
  { value: 10000, label: '10,000' },
  { value: 100000, label: '1 Lac' },
  { value: 1000000, label: '1 Million' },
]

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload || !payload.length) return null
  return (
    <div className="bg-green-950 border border-gold-500/30 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-gray-400 text-[10px] mb-1">{label}</p>
      <p className="text-gold-500 text-sm font-bold font-mono">
        {new Intl.NumberFormat('en-US').format(payload[0].value)}
      </p>
    </div>
  )
}

function formatNumber(n: number) {
  return new Intl.NumberFormat('en-US').format(n || 0)
}
// Indian digit grouping (4,82,300) — used in the category list, as in the app.
function formatIN(n: number) {
  return new Intl.NumberFormat('en-IN').format(n || 0)
}

function timeAgo(dateStr: string) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 120) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

interface CatTotal {
  type: string
  total: number
}
interface RecentItem {
  name: string
  count: number
  type: string
  createdAt: string
  city?: string
  country?: string
}

interface Stats {
  total: number
  today: number
  week: number
  month: number
  year: number
  totalSubmissions: number
  dailyTrend: { date: string; count: number }[]
  categoryBreakdown: { category: string; count: number }[]
  categories?: { type: string; total: number; submissions: number; custom: boolean }[]
  recentActivity: { name: string; count: number; type: string; createdAt: string; city?: string; country?: string }[]
  leaderboard: {
    weekly: { name: string; count: number }[]
    monthly: { name: string; count: number }[]
    allTime: { name: string; count: number }[]
  }
}

export default function DuroodCount() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [cats, setCats] = useState<CatTotal[]>([])
  const [recent, setRecent] = useState<RecentItem[]>([])
  const [loading, setLoading] = useState(true)

  // Counter state
  const [name, setName] = useState('')
  const [category, setCategory] = useState<string>('Durood')
  const [otherCategory, setOtherCategory] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [localCount, setLocalCount] = useState(0)
  const [pulse, setPulse] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitMessage, setSubmitMessage] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [customInput, setCustomInput] = useState('')

  // Categories / recent filter
  const [sel, setSel] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)

  // One request gives everything: totals, categories, leaderboards and the
  // latest senders. (The server keeps these as live running totals.)
  const totalRef = useRef(0)       // highest total this page has shown
  const guardUntil = useRef(0)     // right after a send, ignore older (cached) numbers
  const applyStats = (data: any) => {
    if (!data || typeof data.total !== 'number') return
    // A refresh that was cached just before our own send must not make the
    // counter jump backwards.
    if (Date.now() < guardUntil.current && data.total < totalRef.current) return
    totalRef.current = data.total
    setStats(data)
    try { localStorage.setItem('markaz-durood-stats', JSON.stringify(data)) } catch {}
    const list: CatTotal[] = (data.categories ?? []).map((c: any) => ({ type: String(c.type), total: Number(c.total) || 0 }))
    if (list.length) setCats(list)
    if (Array.isArray(data.recentActivity)) setRecent(data.recentActivity)
  }

  const loadStats = () => {
    fetch('/api/durood/stats', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('stats unavailable'))))
      .then(applyStats)
      .catch(() => {
        // Server busy or over quota — keep showing the last numbers we had.
        try {
          const raw = localStorage.getItem('markaz-durood-stats')
          if (raw) setStats((cur) => cur ?? JSON.parse(raw))
        } catch {}
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadStats()
    // refresh every 8 seconds while the tab is open, and right away when
    // someone comes back to the tab
    const interval = setInterval(() => { if (!document.hidden) loadStats() }, 8000)
    const onVisible = () => { if (!document.hidden) loadStats() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ----- tasbeeh dial -----
  const litBeads = localCount === 0 ? 0 : ((localCount - 1) % BEAD_COUNT) + 1
  const lapsCompleted = Math.floor(localCount / BEAD_COUNT)
  const lastTap = useRef(0)

  const buzz = (ms: number | number[]) => {
    try { if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(ms) } catch {}
  }

  const handleTapCount = () => {
    if (localCount >= MAX_DUROOD) {
      setSubmitError(`Maximum is ${formatNumber(MAX_DUROOD)} per send. Please send this count first.`)
      return
    }
    const next = localCount + 1
    if (next % BEAD_COUNT === 0) buzz([30, 40, 30])
    else if (next % 11 === 0) buzz(18)
    else buzz(8)
    setPulse(true)
    window.clearTimeout(lastTap.current)
    lastTap.current = window.setTimeout(() => setPulse(false), 110)
    setSubmitError('')
    setLocalCount(next)
  }

  // Custom amount box — lets someone type any number (e.g. 786 or 5,000)
  // instead of tapping one count at a time.
  const handleCustomSet = () => {
    const n = parseInt(customInput.replace(/[^0-9]/g, ''), 10)
    if (!n || n < 1) {
      setSubmitError('Please type a number of 1 or more.')
      return
    }
    if (n > MAX_DUROOD) {
      setSubmitError(`Maximum is ${formatNumber(MAX_DUROOD)} per send.`)
      return
    }
    setSubmitError('')
    setLocalCount(n)
    setCustomInput('')
  }

  // Clear: wipes a wrong number (tapped, quick-set or typed) back to 0.
  const handleReset = () => {
    buzz(15)
    setLocalCount(0)
    setCustomInput('')
    setSubmitError('')
    setSubmitMessage('')
  }

  const beads = useMemo(() => {
    const list: { cx: number; cy: number; index: number }[] = []
    for (let i = 0; i < BEAD_COUNT; i++) {
      const angle = -Math.PI / 2 + i * ((2 * Math.PI) / BEAD_COUNT)
      list.push({
        cx: RING_SIZE / 2 + BEAD_ORBIT_RADIUS * Math.cos(angle),
        cy: RING_SIZE / 2 + BEAD_ORBIT_RADIUS * Math.sin(angle),
        index: i,
      })
    }
    return list
  }, [])

  // Shows a send on the counter, categories and recent list immediately —
  // before the server has answered. Replaced by the server's exact numbers
  // when the reply arrives, or undone if saving fails.
  const showOptimistic = (count: number, type: string, who: string) => {
    const createdAt = new Date().toISOString()
    const cat = canonicalDuroodCategory(type)
    const item: RecentItem = { name: who, count, type: cat, createdAt }
    totalRef.current += count
    guardUntil.current = Date.now() + 20000
    setStats((cur) =>
      cur
        ? {
            ...cur,
            total: cur.total + count,
            today: cur.today + count,
            week: cur.week + count,
            month: cur.month + count,
            year: cur.year + count,
            totalSubmissions: cur.totalSubmissions + 1,
            dailyTrend: cur.dailyTrend.map((d, i, a) => (i === a.length - 1 ? { ...d, count: d.count + count } : d)),
            recentActivity: [item, ...cur.recentActivity].slice(0, 10),
          }
        : cur
    )
    setCats((cur) =>
      cur.some((c) => c.type === cat)
        ? cur.map((c) => (c.type === cat ? { ...c, total: c.total + count } : c))
        : [...cur, { type: cat, total: count }]
    )
    setRecent((cur) => [item, ...cur].slice(0, 20))
  }

  const handleSubmit = async () => {
    setSubmitError('')
    setSubmitMessage('')

    if (localCount < 1) {
      setSubmitError('Count at least once before submitting.')
      return
    }
    if (localCount > MAX_DUROOD) {
      setSubmitError(`Maximum is ${formatNumber(MAX_DUROOD)} per send.`)
      return
    }
    if (category === DUROOD_CATEGORY_OTHER && !otherCategory.trim()) {
      setSubmitError('Please tell us which Surah/Durood you recited.')
      return
    }
    const duroodType = category === DUROOD_CATEGORY_OTHER ? otherCategory.trim() : category

    // 1) Update the counter FIRST so it moves the instant Send is pressed.
    const sentCount = localCount
    const snapshot = { stats, cats, recent, total: totalRef.current }
    showOptimistic(sentCount, duroodType, anonymous ? 'Anonymous' : name.trim() || 'Anonymous')
    buzz([30, 40, 30])
    setLocalCount(0)
    setSubmitMessage(`Jazak Allah Khair! ${formatNumber(sentCount)} added to the global count.`)

    // 2) Then save it to the database in the background.
    const undo = (message: string) => {
      totalRef.current = snapshot.total
      guardUntil.current = 0
      setStats(snapshot.stats)
      setCats(snapshot.cats)
      setRecent(snapshot.recent)
      setLocalCount((c) => Math.min(MAX_DUROOD, c + sentCount)) // give the number back so nothing is lost
      setSubmitMessage('')
      setSubmitError(message)
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/durood/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userName: anonymous ? undefined : name || undefined,
          duroodCount: localCount,
          duroodType,
          isAnonymous: anonymous,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        undo(data?.error || 'Could not submit. Please try again.')
        return
      }
      setOtherCategory('')
      // The server sends back the fresh numbers with the reply, so the
      // counter, categories, leaderboard and recent list update instantly.
      if (data?.stats) applyStats({ ...data.stats, recentActivity: data.recent ?? data.stats.recentActivity })
      else loadStats()
      setTimeout(() => setSubmitMessage(''), 4000)
    } catch {
      undo('Could not submit. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // ----- categories: EVERY category is listed, built-in ones even at 0 -----
  const source: CatTotal[] = useMemo(() => {
    if (cats.length > 0) return cats
    // Older/limited API: fall back to what the stats payload carries.
    if (stats?.categories?.length) return stats.categories.map((c) => ({ type: c.type, total: c.total }))
    return (stats?.categoryBreakdown ?? []).map((c) => ({ type: c.category, total: c.count }))
  }, [cats, stats])

  const sortedCats = useMemo(() => {
    const m = new Map<string, number>()
    DUROOD_CATEGORIES.forEach((c) => m.set(c, 0))
    source.forEach((c) => m.set(c.type, (m.get(c.type) ?? 0) + c.total))
    const rank = (t: string) => ((DUROOD_CATEGORIES as readonly string[]).includes(t) ? (DUROOD_CATEGORIES as readonly string[]).indexOf(t) : 999)
    return Array.from(m.entries())
      .map(([type, total]) => ({ type, total }))
      .sort((a, b) => b.total - a.total || rank(a.type) - rank(b.type) || a.type.localeCompare(b.type))
  }, [source])

  const colorOf = (t: string) => {
    const i = sortedCats.findIndex((c) => c.type === t)
    return CAT_COLORS[(i < 0 ? 0 : i) % CAT_COLORS.length]
  }
  const isCustom = (t: string) => !(DUROOD_CATEGORIES as readonly string[]).includes(t) && t !== 'General'

  const grand = sortedCats.reduce((a, c) => a + c.total, 0) || 1
  const maxCat = sortedCats[0]?.total || 1
  const shownCats = expanded ? sortedCats : sortedCats.slice(0, 8)

  const recentList: RecentItem[] = recent.length ? recent : (stats?.recentActivity ?? [])
  const filteredRecent = recentList.filter((r) => sel === null || r.type === sel)
  const visibleRecent = filteredRecent.slice(0, 8)

  const catChips = [...DUROOD_CATEGORIES, DUROOD_CATEGORY_OTHER]

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-950 via-green-900 to-green-950 py-16 px-4">
      <div className="max-w-6xl mx-auto">

        {/* ============================================
            HEADER
            ============================================ */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/10 border border-gold-500/20 mb-4">
            <FaChartLine className="text-gold-500 text-xs" />
            <span className="text-gold-500 text-xs font-medium tracking-wider">LIVE COUNTER</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-3">
            Global <span className="text-gold-500">Durood</span> Count
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto">
            Every real submission from around the world, counted honestly and shown live.
          </p>
        </div>

        {/* ============================================
            COUNTER — tasbeeh dial (tap to count), then send
            ============================================ */}
        <div className="bg-green-850/80 border border-gold-500/20 rounded-2xl p-6 sm:p-8 mb-10">
          <h2 className="text-white font-semibold mb-6 flex items-center gap-2">
            <FaHeart className="text-gold-500" /> Send Your Durood Count
          </h2>

          <div className="grid lg:grid-cols-2 gap-10 items-center">
            {/* ---- dial + count button ---- */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={handleTapCount}
                aria-label="Tap to count"
                className="relative rounded-full select-none touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-gold-500/70 [-webkit-tap-highlight-color:transparent] transition-transform duration-100 ease-out"
                style={{
                  width: RING_SIZE,
                  height: RING_SIZE,
                  transform: pulse ? 'scale(1.06)' : 'scale(1)',
                  boxShadow: '0 10px 40px rgba(212,175,55,0.35)',
                }}
              >
                <svg width={RING_SIZE} height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} className="block">
                  <defs>
                    <linearGradient id="dcGoldRing" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#f7e3a6" />
                      <stop offset="0.35" stopColor="#D4AF37" />
                      <stop offset="0.7" stopColor="#7a5a1c" />
                      <stop offset="1" stopColor="#e9cf86" />
                    </linearGradient>
                    <radialGradient id="dcDisc" cx="50%" cy="38%" r="70%">
                      <stop offset="0" stopColor="#112c1b" />
                      <stop offset="1" stopColor="#050b07" />
                    </radialGradient>
                  </defs>
                  <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_SIZE / 2 - 2} fill="url(#dcGoldRing)" />
                  <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_SIZE / 2 - 9} fill="#07110b" />
                  <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_SIZE / 2 - 11} fill="url(#dcDisc)" />
                  <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={BEAD_ORBIT_RADIUS} stroke="rgba(212,175,55,0.25)" strokeWidth={1} fill="none" />
                  <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_SIZE / 2 - 62} stroke="rgba(212,175,55,0.18)" strokeWidth={1} fill="rgba(212,175,55,0.05)" />
                  {beads.map((bead) => {
                    const lit = bead.index < litBeads
                    const isActive = bead.index === litBeads - 1
                    return (
                      <circle
                        key={bead.index}
                        cx={bead.cx}
                        cy={bead.cy}
                        r={isActive ? 7 : 4.5}
                        fill={lit ? '#f1d27a' : 'rgba(255,255,255,0.1)'}
                        stroke={isActive ? '#fff6df' : 'transparent'}
                        strokeWidth={isActive ? 2 : 0}
                      />
                    )
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-12">
                  <span
                    className="font-black font-mono tabular-nums leading-none whitespace-nowrap text-[#fff6df]"
                    style={{
                      fontSize: (() => { const L = formatNumber(localCount).length; return L <= 3 ? 62 : L <= 5 ? 50 : L <= 7 ? 38 : L <= 9 ? 30 : 26 })(),
                      textShadow: '0 0 14px rgba(212,175,55,0.8)',
                    }}
                  >
                    {formatNumber(localCount)}
                  </span>
                  <span className="text-gold-500 text-xs font-bold mt-1.5">
                    {lapsCompleted > 0 ? `${lapsCompleted} lap${lapsCompleted > 1 ? 's' : ''} · ` : ''}
                    {litBeads}/{BEAD_COUNT}
                  </span>
                  <span className="text-white/40 text-[9.5px] font-bold tracking-[0.22em] mt-2">TAP TO COUNT</span>
                </div>
              </button>

              <button
                type="button"
                onClick={handleTapCount}
                aria-label="Count"
                className="mt-7 w-full max-w-sm h-16 rounded-xl border border-[#fff6df]/60 bg-gradient-to-b from-[#f7e3a6] via-gold-500 to-[#8a6a22] shadow-[0_6px_24px_rgba(212,175,55,0.35)] flex items-center justify-center gap-4 active:scale-[0.98] transition select-none touch-manipulation [-webkit-tap-highlight-color:transparent]"
              >
                <span className="w-10 h-10 rounded-lg bg-[#1a1405] flex items-center justify-center text-[#f7e3a6]">
                  <FaPlus />
                </span>
                <span className="text-[#1a1405] text-xl font-black tracking-[0.3em]">COUNT</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={localCount === 0}
                aria-label="Clear count back to zero"
                className={`mt-3 w-full max-w-sm h-12 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition select-none touch-manipulation ${
                  localCount === 0
                    ? 'border-white/10 bg-white/5 text-gray-600 cursor-not-allowed'
                    : 'border-red-400/50 bg-red-500/10 text-red-300 hover:bg-red-500/20 active:scale-[0.98]'
                }`}
              >
                <FaRedo className="text-xs" /> Clear count (wrong number? start again)
              </button>
            </div>

            {/* ---- category, quick set, name, send ---- */}
            <div className="space-y-5">
              <div>
                <label className="text-gray-400 text-[11px] font-semibold uppercase tracking-wider block mb-2">Category</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {catChips.map((c, i) => {
                    const selected = category === c
                    const isOther = c === DUROOD_CATEGORY_OTHER
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategory(c)}
                        aria-pressed={selected}
                        style={{ animationDelay: `${i * 40}ms` }}
                        className={`dc-rise dc-opt ${selected ? 'dc-opt-on dc-select' : ''} relative h-[52px] w-full px-2 flex items-center justify-center text-center text-[12.5px] leading-tight font-semibold border transition-all duration-200 active:scale-[0.97] ${
                          selected
                            ? 'bg-gradient-to-b from-[#f7e3a6] via-gold-500 to-[#a8821f] border-[#fff6df]/70 text-green-950 shadow-[0_6px_18px_rgba(212,175,55,0.35)]'
                            : `bg-white/5 text-gray-200 hover:bg-white/10 hover:-translate-y-0.5 hover:border-gold-500/50 ${
                                isOther ? 'border-dashed border-white/25' : 'border-white/10'
                              }`
                        }`}
                      >
                        {selected && <FaCheckCircle className="absolute top-1 right-1 text-[10px] text-green-950/70" />}
                        <span className="line-clamp-2">{c}</span>
                      </button>
                    )
                  })}
                </div>
                {category === DUROOD_CATEGORY_OTHER && (
                  <input
                    type="text"
                    value={otherCategory}
                    maxLength={60}
                    onChange={(e) => setOtherCategory(e.target.value)}
                    placeholder="e.g. Surah Kahf, Durood-e-Ibrahimi..."
                    className="w-full mt-3 px-3 py-2.5 bg-green-950 border border-gold-500/20 focus:border-gold-500 outline-none text-white text-sm transition"
                  />
                )}
              </div>

              <div>
                <label className="text-gray-400 text-[11px] font-semibold uppercase tracking-wider block mb-2">Quick Set</label>
                <div className="grid grid-cols-4 gap-2">
                  {QUICK_COUNTS.map((qc, i) => {
                    const on = localCount === qc.value
                    return (
                      <button
                        key={qc.value}
                        type="button"
                        onClick={() => { setSubmitError(''); setLocalCount(qc.value) }}
                        aria-label={`Set count to ${formatNumber(qc.value)}`}
                        title={formatNumber(qc.value)}
                        style={{ animationDelay: `${i * 35}ms` }}
                        className={`dc-rise dc-opt ${on ? 'dc-opt-on dc-select' : ''} h-10 w-full px-1 flex items-center justify-center text-xs font-bold border whitespace-nowrap transition-all duration-200 active:scale-[0.96] ${
                          on
                            ? 'bg-gradient-to-b from-[#f7e3a6] via-gold-500 to-[#a8821f] border-[#fff6df]/70 text-green-950 shadow-[0_4px_14px_rgba(212,175,55,0.35)]'
                            : 'bg-white/5 border-white/10 text-gray-200 hover:bg-white/10 hover:-translate-y-0.5 hover:border-gold-500/50'
                        }`}
                      >
                        {qc.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Custom Durood send box — type any number you recited */}
              <div>
                <label className="text-gray-400 text-[11px] font-semibold uppercase tracking-wider block mb-2">
                  Custom Durood Count
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={customInput}
                    maxLength={8}
                    onChange={(e) => setCustomInput(e.target.value.replace(/[^0-9]/g, ''))}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleCustomSet() } }}
                    placeholder="Type your own number, e.g. 786"
                    className="flex-1 min-w-0 px-3 py-2.5 bg-green-950 border border-gold-500/20 focus:border-gold-500 outline-none text-white text-sm transition"
                  />
                  <button
                    type="button"
                    onClick={handleCustomSet}
                    className="px-5 py-2.5 bg-gold-500 hover:bg-gold-600 text-green-950 text-sm font-bold transition"
                  >
                    Set
                  </button>
                </div>
                <p className="text-gray-500 text-[11px] mt-1.5">
                  Recited elsewhere? Type the total here, press Set, then Send. Up to {formatNumber(MAX_DUROOD)} per send.
                </p>
              </div>

              <div>
                <label className="text-gray-400 text-[11px] font-semibold uppercase tracking-wider block mb-2">Your Name (optional)</label>
                <input
                  type="text"
                  value={name}
                  disabled={anonymous}
                  maxLength={60}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Anonymous"
                  className="w-full px-3 py-2.5 bg-green-950 border border-gold-500/20 focus:border-gold-500 outline-none text-white text-sm transition disabled:opacity-50"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="rounded border-white/20 bg-white/5"
                />
                Submit anonymously
              </label>

              {submitError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-3 py-2">{submitError}</div>
              )}
              {submitMessage && (
                <div className="bg-green-500/10 border border-green-500/30 text-green-300 text-sm px-3 py-2">{submitMessage}</div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-28 h-12 border border-white/20 bg-white/5 hover:bg-white/10 text-gray-200 text-sm font-bold flex items-center justify-center gap-2 transition"
                >
                  <FaRedo className="text-xs" /> Clear
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting || localCount < 1}
                  className={`flex-1 h-12 border border-white/10 text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                    submitting || localCount < 1
                      ? 'bg-[#222e27] text-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-b from-[#22a066] to-[#13633c] text-white hover:brightness-110'
                  }`}
                >
                  {submitting ? <FaSpinner className="animate-spin" /> : <FaPaperPlane />}
                  {submitting ? 'Sending...' : 'Send to the world'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-500 text-sm">
            <FaSpinner className="animate-spin mr-2" /> Loading live stats...
          </div>
        ) : stats ? (
          <>
            {/* ============================================
                TOTALS
                ============================================ */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
              {[
                { label: 'All-Time Total', value: stats.total, color: STAT_COLORS.total, icon: <FaMosque />, big: true },
                { label: 'Today', value: stats.today, color: STAT_COLORS.today, icon: <FaCalendarDay /> },
                { label: 'Current Week', value: stats.week, color: STAT_COLORS.week, icon: <FaCalendarWeek /> },
                { label: 'Current Month', value: stats.month, color: STAT_COLORS.month, icon: <FaCalendarAlt /> },
                { label: 'Current Year', value: stats.year, color: STAT_COLORS.year, icon: <FaCalendarCheck /> },
              ].map((c) => (
                <div
                  key={c.label}
                  className={`border border-t-[3px] p-5 ${c.big ? 'col-span-2 lg:col-span-1' : ''}`}
                  style={{ backgroundColor: `${c.color}1a`, borderColor: `${c.color}55`, borderTopColor: c.color }}
                >
                  <div
                    className="w-7 h-7 flex items-center justify-center text-sm mb-2"
                    style={{ backgroundColor: `${c.color}2e`, color: c.color }}
                  >
                    {c.icon}
                  </div>
                  <div className="text-gray-300 text-xs font-semibold">{c.label}</div>
                  <div
                    className={`font-black font-mono tabular-nums mt-1 ${c.big ? 'text-2xl sm:text-3xl' : 'text-xl'}`}
                    style={{ color: c.color }}
                  >
                    {formatNumber(c.value)}
                  </div>
                </div>
              ))}
            </div>

            {/* Colourful bar chart: today vs week vs month vs year */}
            <div className="border border-gold-500/20 bg-white/[0.04] p-5 mb-8">
              <h3 className="text-white font-bold text-sm mb-4">Durood sent</h3>
              <div className="flex gap-3 sm:gap-6 h-44">
                {(() => {
                  const bars = [
                    { label: 'Today', value: stats.today || 0, color: STAT_COLORS.today },
                    { label: 'Week', value: stats.week || 0, color: STAT_COLORS.week },
                    { label: 'Month', value: stats.month || 0, color: STAT_COLORS.month },
                    { label: 'Year', value: stats.year || 0, color: STAT_COLORS.year },
                  ]
                  const max = Math.max(...bars.map((b) => b.value), 1)
                  return bars.map((b) => (
                    <div key={b.label} className="flex-1 flex flex-col items-center min-w-0">
                      <span className="text-xs font-extrabold font-mono tabular-nums mb-1.5 truncate max-w-full" style={{ color: b.color }}>
                        {formatNumber(b.value)}
                      </span>
                      <div className="flex-1 w-full flex items-end bg-white/5">
                        <div
                          className="w-full transition-all duration-700"
                          style={{
                            height: `${Math.max(6, Math.round((b.value / max) * 100))}%`,
                            background: `linear-gradient(180deg, ${b.color}, ${b.color}55)`,
                          }}
                        />
                      </div>
                      <span className="text-gray-400 text-[11px] font-semibold mt-1.5">{b.label}</span>
                    </div>
                  ))
                })()}
              </div>
            </div>

            {/* ============================================
                CATEGORIES (every category, incl. custom ones)
                + RECENT DUROOD — same as the app
                ============================================ */}
            <div className="grid lg:grid-cols-2 gap-6 mb-8 items-start">
              {/* ---- Categories ---- */}
              <div className="border border-gold-500/20 bg-white/[0.03] p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-4">
                  <FaChartLine className="text-gold-500 text-sm" />
                  <h3 className="text-white font-bold text-sm">Categories</h3>
                  <div className="flex-1 h-px bg-gold-500/30" />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-4">
                  {[null, ...(expanded ? sortedCats : sortedCats.slice(0, 7)).map((c) => c.type)].map((n, i) => {
                    const on = sel === n
                    const col = n === null ? '#D4AF37' : colorOf(n)
                    return (
                      <button
                        key={n ?? 'all'}
                        type="button"
                        onClick={() => setSel(on && n !== null ? null : n)}
                        title={n ?? 'All'}
                        style={{
                          animationDelay: `${i * 35}ms`,
                          borderColor: on ? col : 'rgba(255,255,255,0.14)',
                          borderLeftColor: col,
                          backgroundColor: on ? col : 'rgba(255,255,255,0.05)',
                          color: on ? '#10170f' : '#d8e0da',
                          fontWeight: on ? 800 : 600,
                        }}
                        className="dc-rise h-9 w-full px-2 text-xs border border-l-[3px] flex items-center justify-center text-center transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
                      >
                        <span className="truncate">{n ?? 'All'}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="border border-gold-500/20 bg-white/[0.04] p-3 space-y-2">
                  {shownCats.map((c, i) => {
                    const col = colorOf(c.type)
                    const dim = sel !== null && sel !== c.type
                    const active = sel === c.type
                    return (
                      <button
                        key={c.type}
                        type="button"
                        onClick={() => setSel(sel === c.type ? null : c.type)}
                        style={{
                          animationDelay: `${i * 55}ms`,
                          opacity: dim ? 0.38 : 1,
                          borderColor: active ? col : 'rgba(255,255,255,0.08)',
                          backgroundColor: active ? `${col}14` : 'rgba(255,255,255,0.03)',
                        }}
                        className="dc-rise flex items-center gap-3 w-full h-[62px] px-3 text-left border transition-all duration-200 hover:-translate-y-px hover:bg-white/[0.06]"
                      >
                        <span
                          className="w-7 h-7 shrink-0 flex items-center justify-center text-[11px] font-black"
                          style={{ background: `${col}22`, color: col, border: `1px solid ${col}66` }}
                        >
                          {i + 1}
                        </span>
                        <span className="flex-1 min-w-0 flex flex-col justify-center gap-1.5">
                          <span className="flex items-center gap-1.5">
                            <span className="text-white text-[12.5px] font-semibold truncate">{c.type}</span>
                            {isCustom(c.type) && (
                              <span className="shrink-0 border border-[rgba(245,185,66,0.4)] bg-[rgba(245,185,66,0.15)] text-[#f5d98a] text-[8.5px] font-extrabold tracking-[0.08em] px-1.5 py-px">
                                CUSTOM
                              </span>
                            )}
                            <span className="flex-1" />
                            <span className="text-xs font-extrabold tabular-nums whitespace-nowrap" style={{ color: col }}>
                              {formatIN(c.total)} · {Math.round((c.total / grand) * 100)}%
                            </span>
                          </span>
                          <span className="block h-[6px] bg-white/[0.07] overflow-hidden">
                            <span
                              className="dc-bar block h-full transition-[width] duration-700 ease-out"
                              style={{
                                animationDelay: `${150 + i * 55}ms`,
                                width: `${c.total > 0 ? Math.max(3, (c.total / maxCat) * 100) : 0}%`,
                                background: `linear-gradient(90deg, ${col}, ${col}88)`,
                              }}
                            />
                          </span>
                        </span>
                      </button>
                    )
                  })}
                  {sortedCats.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setExpanded((e) => !e)}
                      className="w-full h-10 border border-gold-500/40 text-gold-500 text-xs font-bold hover:bg-gold-500/10 transition"
                    >
                      {expanded ? 'Show top 8 only' : `Show all ${sortedCats.length} categories`}
                    </button>
                  )}
                </div>
              </div>

              {/* ---- Recent Durood ---- */}
              <div className="border border-gold-500/20 bg-white/[0.03] p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-1.5">
                  <FaClock className="text-gold-500 text-sm" />
                  <h3 className="text-white font-bold text-sm">Recent Durood</h3>
                  <div className="flex-1 h-px bg-gold-500/30" />
                </div>
                <p className="text-white/50 text-[11.5px] mb-3">
                  {sel === null ? 'Showing all categories' : `Showing ${sel} only`}
                </p>

                {visibleRecent.length === 0 ? (
                  <p className="text-white/50 text-sm text-center py-8">
                    {recentList.length === 0 ? 'No Durood sent yet — be the first!' : 'No Durood sent in this category yet.'}
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[34rem] overflow-y-auto scrollbar-hide">
                    {visibleRecent.map((r, i) => {
                      const col = colorOf(r.type)
                      const place = (r as RecentItem).city || (r as RecentItem).country || ''
                      return (
                        <div
                          key={`${r.createdAt}-${i}`}
                          className="flex items-center gap-3 p-2.5 border border-white/[0.08] border-l-[3px] bg-white/[0.03]"
                          style={{ borderLeftColor: col }}
                        >
                          <div
                            className="w-[30px] h-[30px] flex items-center justify-center text-[13px] font-extrabold text-[#10170f] flex-shrink-0"
                            style={{ backgroundColor: col }}
                          >
                            {(r.name?.[0] ?? 'A').toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-white text-[13px] font-bold truncate">
                              {r.name}
                              {place ? ` · ${place}` : ''}
                            </p>
                            <span
                              className="inline-block mt-1 border px-1.5 py-0.5 text-[10.5px] font-bold"
                              style={{ color: col, borderColor: `${col}66`, backgroundColor: `${col}1a` }}
                            >
                              {r.type}
                              {isCustom(r.type) ? ' · custom' : ''}
                            </span>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-sm font-extrabold tabular-nums" style={{ color: col }}>
                              {formatIN(r.count)}
                            </p>
                            <p className="text-white/50 text-[10.5px] mt-0.5">{timeAgo(r.createdAt)}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* ============================================
                TREND + LEADERBOARDS
                ============================================ */}
            <div className="grid lg:grid-cols-3 gap-6 mb-8">
              <div className="bg-green-850/80 border border-gold-500/20 border-t-[3px] border-t-[#38bdf8] rounded-xl p-5">
                <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                  <FaChartLine className="text-[#38bdf8]" /> Last 30 Days
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.dailyTrend}>
                      <defs>
                        <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="trendStroke" x1="0" y1="0" x2="1" y2="0">
                          {RAINBOW.map((c, i) => (
                            <stop key={c + i} offset={`${(i / (RAINBOW.length - 1)) * 100}%`} stopColor={c} />
                          ))}
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#D4AF37" strokeOpacity={0.08} />
                      <XAxis dataKey="date" stroke="#9CA3AF" fontSize={10} tickLine={false} axisLine={false}
                        tickFormatter={(d) => new Date(d).getDate().toString()} />
                      <YAxis stroke="#9CA3AF" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Area type="monotone" dataKey="count" stroke="url(#trendStroke)" strokeWidth={2.5} fill="url(#trendGradient)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-green-850/80 border border-gold-500/20 border-t-[3px] border-t-[#a78bfa] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gold-500/10 flex items-center gap-2">
                  <FaCrown className="text-yellow-400" />
                  <h3 className="text-white font-semibold">Top This Month</h3>
                </div>
                <div className="p-4 space-y-2">
                  {stats.leaderboard.monthly.length === 0 ? (
                    <p className="text-gray-500 text-sm text-center py-6">No submissions yet this month</p>
                  ) : (
                    stats.leaderboard.monthly.map((s, i) => (
                      <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-gold-500/5 transition">
                        <div className="flex items-center gap-3">
                          <span className={`flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
                            i === 0 ? 'bg-yellow-400/20 text-yellow-400' :
                            i === 1 ? 'bg-gray-400/20 text-gray-300' :
                            i === 2 ? 'bg-amber-600/20 text-amber-500' : 'text-gray-500'
                          }`}>{i + 1}</span>
                          <span className="text-sm text-white truncate">{s.name}</span>
                        </div>
                        <span className="text-sm text-gold-500 font-mono">{formatNumber(s.count)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-green-850/80 border border-gold-500/20 border-t-[3px] border-t-[#4ade80] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gold-500/10 flex items-center gap-2">
                  <FaUserFriends className="text-green-400" />
                  <h3 className="text-white font-semibold">Top This Week</h3>
                </div>
                <div className="p-4 space-y-2">
                  {stats.leaderboard.weekly.length === 0 ? (
                    <p className="text-gray-500 text-sm text-center py-6">No submissions yet this week</p>
                  ) : (
                    stats.leaderboard.weekly.map((s, i) => (
                      <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-gold-500/5 transition">
                        <div className="flex items-center gap-3">
                          <span className={`flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
                            i === 0 ? 'bg-yellow-400/20 text-yellow-400' :
                            i === 1 ? 'bg-gray-400/20 text-gray-300' :
                            i === 2 ? 'bg-amber-600/20 text-amber-500' : 'text-gray-500'
                          }`}>{i + 1}</span>
                          <span className="text-sm text-white truncate">{s.name}</span>
                        </div>
                        <span className="text-sm text-gold-500 font-mono">{formatNumber(s.count)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </>
        ) : null}

        {/* ============================================
            QURAN VERSE FOOTER
            ============================================ */}
        <div className="bg-gold-500/10 border border-gold-500/20 rounded-xl p-6 text-center">
          <FaMosque className="text-gold-500 text-2xl mx-auto mb-2" />
          <p className="text-gray-300 text-sm">
            &ldquo;The best of you are those who send the most blessings upon me.&rdquo;
            <span className="block text-gold-500 text-xs mt-1">— Prophet Muhammad ﷺ</span>
          </p>
        </div>

        <div className="mt-12 flex items-center justify-center gap-4">
          <div className="w-16 h-px bg-gradient-to-r from-transparent to-gold-500/30"></div>
          <div className="flex items-center gap-2">
            <div className="w-1 h-1 rounded-full bg-gold-500/40"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-gold-500 shadow-lg shadow-gold-500/50"></div>
            <div className="w-1 h-1 rounded-full bg-gold-500/40"></div>
          </div>
          <div className="w-16 h-px bg-gradient-to-l from-transparent to-gold-500/30"></div>
        </div>

        <div className="mt-3 text-center">
          <p className="text-[10px] text-gray-600 tracking-wider">
            <FaHeart className="inline mr-1.5 text-gold-500/30 text-[10px] animate-pulse" />
            Spreading blessings of Durood Shareef worldwide
          </p>
        </div>

      </div>
    </div>
  )
}
