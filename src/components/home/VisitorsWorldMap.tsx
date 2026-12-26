'use client'

import { useEffect, useMemo, useState } from 'react'
import { ComposableMap, Geographies, Geography, Sphere, Graticule, Marker } from 'react-simple-maps'
import { geoDistance } from 'd3-geo'
import { FaGlobeAmericas, FaUsers, FaFlag, FaBolt, FaSpinner, FaCircle } from 'react-icons/fa'
import { countryCodeToFlag } from '@/lib/geo/countryFlag'

const GEO_URL = '/data/world-110m.json'
const POLL_MS = 180000
const GLOBE_SIZE = 440
const GLOBE_SCALE = 190
// Degrees of longitude the globe spins per animation tick — a full
// rotation takes a couple of minutes, slow enough to feel ambient rather
// than distracting.
const SPIN_STEP = 0.06
const STAT_COLORS = ['#ffd966', '#6ee7c8', '#8fcaff']

interface CountryStat {
  country: string
  countryCode: string
  visitors: number
  visits: number
}

interface MarkerPoint {
  lat: number
  lng: number
  city: string
  country: string
  countryCode: string
  count: number
}

interface RecentVisitor {
  city: string
  country: string
  countryCode: string
  lastSeenAt: string
}

interface VisitorStats {
  totalVisitors: number
  totalVisits: number
  totalCountries: number
  newToday: number
  topCountries: CountryStat[]
  markers: MarkerPoint[]
  recentVisitors: RecentVisitor[]
}

function formatNumber(n: number) {
  return new Intl.NumberFormat('en-US').format(n || 0)
}

function markerRadius(count: number) {
  return Math.min(9, Math.max(3, 3 + Math.sqrt(count) * 1.3))
}

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime()
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000))
  if (diffSec < 60) return 'just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  return `${diffDay}d ago`
}

export default function VisitorsWorldMap() {
  const [stats, setStats] = useState<VisitorStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  // Orthographic "camera" rotation — [longitude, latitude, roll]. Starts
  // centered on Africa/Europe/the Middle East (a good default frame with
  // plenty of visible landmass) and auto-spins slowly, pausing while the
  // visitor's cursor is over the globe so they can read a marker's tooltip.
  const [rotate, setRotate] = useState<[number, number, number]>([-20, -12, 0])
  const [spinning, setSpinning] = useState(true)

  useEffect(() => {
    if (!spinning) return
    const t = setInterval(() => {
      setRotate(([lambda, phi, gamma]) => [lambda - SPIN_STEP, phi, gamma])
    }, 30)
    return () => clearInterval(t)
  }, [spinning])

  useEffect(() => {
    let cancelled = false

    const load = () => {
      fetch('/api/visitors/stats')
        .then((res) => {
          if (!res.ok) throw new Error('bad response')
          return res.json()
        })
        .then((data: VisitorStats) => {
          if (cancelled) return
          setStats(data)
          setFailed(false)
        })
        .catch(() => {
          if (!cancelled) setFailed(true)
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }

    load()
    const interval = setInterval(() => { if (!document.hidden) load() }, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  const statCards = useMemo(
    () => [
      { icon: <FaUsers />, label: 'Total Visitors', value: stats ? formatNumber(stats.totalVisitors) : '—' },
      { icon: <FaFlag />, label: 'Countries Reached', value: stats ? formatNumber(stats.totalCountries) : '—' },
      { icon: <FaBolt />, label: 'New Today', value: stats ? formatNumber(stats.newToday) : '—' },
    ],
    [stats]
  )

  const hasData = !!stats && stats.totalVisitors > 0

  // Only markers on the near hemisphere should render — a raw projection
  // of a far-side point would otherwise get mirrored onto the visible
  // face, which looks like a ghost dot floating on the wrong continent.
  const visibleMarkers = useMemo(() => {
    if (!stats) return []
    const center: [number, number] = [-rotate[0], -rotate[1]]
    return stats.markers.filter((m) => geoDistance([m.lng, m.lat], center) < Math.PI / 2)
  }, [stats, rotate])

  return (
    <div className="pt-panel relative min-w-0 border border-gold-500/40 rounded p-4 sm:p-6 shadow-lg shadow-black/20">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-gold-500/10 border border-gold-500/20 text-gold-500">
            <FaGlobeAmericas className="text-sm" />
          </div>
          <div>
            <h3 className="text-white font-bold text-lg leading-tight">Visitors Worldwide</h3>
            <p className="text-gray-100 text-[11px]">Every Durood lover, live on the map</p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-green-400/30 bg-green-400/10 text-[11px] font-semibold text-green-400">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-400"></span>
          </span>
          Live
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14 text-gray-100 text-sm gap-2">
          <FaSpinner className="animate-spin" /> Loading visitor data...
        </div>
      ) : failed ? (
        <div className="flex items-center justify-center py-14 text-gray-100 text-sm text-center px-6">
          Visitor map is temporarily unavailable — please check back shortly.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-[320px_minmax(0,1fr)] gap-4 items-center">
          {/* Globe */}
          <div
            className="relative overflow-hidden flex items-center justify-center py-6 min-w-0"
            onMouseEnter={() => setSpinning(false)}
            onMouseLeave={() => setSpinning(true)}
          >
            <div aria-hidden className="globe-ring pointer-events-none absolute h-[96%] aspect-square rounded-full border-2 border-dashed border-gold-500/60" />
            <div aria-hidden className="pointer-events-none absolute h-[90%] aspect-square rounded-full border border-gold-500/30 shadow-[0_0_50px_rgba(212,175,55,0.3)]" />
            <ComposableMap
              width={GLOBE_SIZE}
              height={GLOBE_SIZE}
              projection="geoOrthographic"
              projectionConfig={{ scale: GLOBE_SCALE, rotate }}
              className="w-full max-w-[270px] h-auto block drop-shadow-[0_18px_30px_rgba(15,23,20,0.35)]"
            >
              <defs>
                <radialGradient id="globeOcean" cx="32%" cy="30%" r="80%">
                  <stop offset="0%" stopColor="#4fa3d1" />
                  <stop offset="45%" stopColor="#1f6fa3" />
                  <stop offset="80%" stopColor="#0e3f61" />
                  <stop offset="100%" stopColor="#082539" />
                </radialGradient>
              </defs>

              <Sphere id="rsm-sphere" fill="url(#globeOcean)" stroke="#0e3f61" strokeWidth={0.75} />
              <Graticule stroke="rgba(255,255,255,0.15)" strokeWidth={0.4} />

              <Geographies geography={GEO_URL}>
                {({ geographies }) =>
                  geographies.map((geo) => (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      fill="#3f8a52"
                      stroke="#2a5f39"
                      strokeWidth={0.4}
                      className="outline-none focus:outline-none"
                    />
                  ))
                }
              </Geographies>

              {visibleMarkers.map((m, i) => {
                const r = markerRadius(m.count)
                return (
                  <Marker key={i} coordinates={[m.lng, m.lat]}>
                    <title>
                      {(m.city ? `${m.city}, ` : '') + m.country} — {formatNumber(m.count)}{' '}
                      {m.count === 1 ? 'visitor' : 'visitors'}
                    </title>
                    <circle r={r + 3} fill="#D4AF37" opacity={0.3} className="animate-ping" />
                    <circle r={r} fill="#D4AF37" stroke="#7a5b0e" strokeWidth={0.6} />
                  </Marker>
                )
              })}
            </ComposableMap>

            {!hasData && (
              <div className="absolute inset-0 flex items-center justify-center bg-green-950/70 px-6">
                <p className="text-gray-100 text-xs text-center max-w-xs">
                  You&apos;re helping start this map — every new visitor from now on will appear here in real time.
                </p>
              </div>
            )}
          </div>

          <div className="min-w-0">
          <div className="grid grid-cols-3 gap-2 mb-4">
            {statCards.map((s, i) => (
              <div key={i} className="pt-stat rounded border border-white/20 bg-white/10 px-2 py-3 flex flex-col items-center text-center gap-1" style={{ animationDelay: `${i * 0.12}s` }}>
                <span className="text-sm" style={{ color: STAT_COLORS[i] }}>{s.icon}</span>
                <span className="text-2xl font-bold tabular-nums leading-none" style={{ color: STAT_COLORS[i] }}>{s.value}</span>
                <span className="text-white text-xs font-semibold leading-tight">{s.label}</span>
              </div>
            ))}
          </div>

          {/* Top countries + live activity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 ">
            <div>
              <p className="text-[#ffe08a] text-sm mb-2 font-bold border-b border-gold-500/40 pb-1">Top Countries</p>
              {stats && stats.topCountries.length > 0 ? (
                <div className="space-y-1.5">
                  {stats.topCountries.slice(0, 5).map((c) => {
                    const max = stats.topCountries[0]?.visitors || 1
                    const pct = Math.max(6, Math.round((c.visitors / max) * 100))
                    return (
                      <div key={c.countryCode} className="flex items-center gap-2">
                        <span className="text-sm shrink-0 text-white">{countryCodeToFlag(c.countryCode)}</span>
                        <span className="text-gray-100 text-xs truncate flex-1">{c.country}</span>
                        <div className="w-14 h-1.5 rounded-full bg-white/5 overflow-hidden shrink-0">
                          <div className="h-full bg-gold-500/70 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-gold-400 text-xs font-semibold tabular-nums tabular-nums w-6 text-right shrink-0">
                          {c.visitors}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-gray-200 text-xs">No countries yet.</p>
              )}
            </div>

            <div>
              <p className="text-[#ffe08a] text-sm mb-2 font-bold border-b border-gold-500/40 pb-1">Recent Activity</p>
              {stats && stats.recentVisitors.length > 0 ? (
                <div className="space-y-1.5">
                  {stats.recentVisitors.slice(0, 5).map((v, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <FaCircle className="text-green-400 text-[5px] shrink-0" />
                      <span className="text-gray-100 truncate flex-1">
                        <span className="text-white">{countryCodeToFlag(v.countryCode)}</span> {v.city ? `${v.city}, ` : ''}
                        {v.country}
                      </span>
                      <span className="text-gray-200 shrink-0">{timeAgo(v.lastSeenAt)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-200 text-xs">No activity yet.</p>
              )}
            </div>
          </div>
          </div>
          </div>
        </>
      )}
    </div>
  )
}
