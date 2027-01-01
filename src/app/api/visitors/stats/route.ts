import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/firestore'
import { fillMissingLocations } from '@/lib/members/location'
import { cached, cacheHeaders, envSeconds } from '@/lib/cache/ttlCache'

// Without this, Next.js would cache the response at build time and the
// map/stats would freeze at whatever they were on the last deploy.
export const dynamic = 'force-dynamic'

interface VisitorRow {
  country: string
  countryCode: string
  city: string
  latitude: number
  longitude: number
  visitCount: number
  firstSeenAt: Date
  lastSeenAt: Date
}

// midnight in Pakistan (or STATS_TZ_OFFSET_MINUTES), the same as the counter
function startOfDay(d: Date) {
  const offset = (Number(process.env.STATS_TZ_OFFSET_MINUTES ?? 300) || 0) * 60 * 1000
  const day = 24 * 60 * 60 * 1000
  return new Date(Math.floor((d.getTime() + offset) / day) * day - offset)
}

async function computeVisitorStats() {
  {
    const db = getDb()
    // Registered members only. The response keeps its old field names
    // ("visitors") so that apps already installed go on working.
    const snap = await db
      .collection('users')
      .where('role', '==', 'USER')
      .select('country', 'countryCode', 'city', 'latitude', 'longitude', 'isActive', 'createdAt', 'locationChecked')
      .get()

    const filled = await fillMissingLocations(snap.docs)

    const rows: VisitorRow[] = snap.docs
      .map((doc) => ({ ...doc.data(), ...filled.get(doc.id) }) as any)
      .filter((d) => d.isActive !== false)
      .map((d) => {
        const joined = d.createdAt?.toDate ? d.createdAt.toDate() : new Date(d.createdAt)
        return {
          country: d.country || 'Unknown',
          countryCode: d.countryCode || 'XX',
          city: d.city || '',
          latitude: typeof d.latitude === 'number' ? d.latitude : 0,
          longitude: typeof d.longitude === 'number' ? d.longitude : 0,
          visitCount: 1,
          firstSeenAt: joined,
          lastSeenAt: joined,
        }
      })

    const todayStart = startOfDay(new Date())

    const totalVisitors = rows.length
    const totalVisits = rows.reduce((sum, r) => sum + r.visitCount, 0)
    const newToday = rows.filter((r) => r.firstSeenAt >= todayStart).length

    const countryCodes = new Set(rows.map((r) => r.countryCode).filter((c) => c && c !== 'XX'))
    const totalCountries = countryCodes.size

    // Top countries — grouped for the "reached" leaderboard panel.
    const countryMap = new Map<string, { country: string; countryCode: string; visitors: number; visits: number }>()
    for (const r of rows) {
      if (!r.countryCode || r.countryCode === 'XX') continue
      const existing = countryMap.get(r.countryCode)
      if (existing) {
        existing.visitors += 1
        existing.visits += r.visitCount
      } else {
        countryMap.set(r.countryCode, {
          country: r.country,
          countryCode: r.countryCode,
          visitors: 1,
          visits: r.visitCount,
        })
      }
    }
    const topCountries = Array.from(countryMap.values())
      .sort((a, b) => b.visitors - a.visitors)
      .slice(0, 10)

    // Map markers — nearby visitors (within ~0.5°, roughly city-sized) are
    // clustered into a single point sized by count, so the map stays
    // readable instead of stacking hundreds of overlapping dots.
    const markerMap = new Map<
      string,
      { lat: number; lng: number; city: string; country: string; countryCode: string; count: number }
    >()
    for (const r of rows) {
      if (!r.latitude || !r.longitude) continue
      const lat = Math.round(r.latitude * 2) / 2
      const lng = Math.round(r.longitude * 2) / 2
      const key = `${lat},${lng}`
      const existing = markerMap.get(key)
      if (existing) {
        existing.count += 1
      } else {
        markerMap.set(key, { lat, lng, city: r.city, country: r.country, countryCode: r.countryCode, count: 1 })
      }
    }
    const markers = Array.from(markerMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 400)

    // Recently joined members (city only, never names).
    const recentVisitors = rows
      .filter((r) => r.countryCode !== 'XX')
      .sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime())
      .slice(0, 8)
      .map((r) => ({
        city: r.city,
        country: r.country,
        countryCode: r.countryCode,
        lastSeenAt: r.lastSeenAt,
      }))

    return {
      totalVisitors,
      totalVisits,
      totalCountries,
      newToday,
      topCountries,
      markers,
      recentVisitors,
    }
  }
}

// Visitor numbers change slowly, so cache longer (VISITORS_CACHE_SECONDS).
const VISITORS_TTL_SECONDS = envSeconds('VISITORS_CACHE_SECONDS', 900)

export async function GET() {
  try {
    const { value } = await cached('members:stats', VISITORS_TTL_SECONDS * 1000, computeVisitorStats)
    return NextResponse.json(value, { headers: cacheHeaders(VISITORS_TTL_SECONDS) })
  } catch (error) {
    console.error('Visitor stats error:', error)
    return NextResponse.json({ error: 'Something went wrong loading member stats.' }, { status: 500 })
  }
}
