import { NextResponse } from 'next/server'
import { cached, liveCacheHeaders, envSeconds } from '@/lib/cache/ttlCache'
import { buildStats, getSummary } from '@/lib/durood/stats'

export const dynamic = 'force-dynamic'

// Total Durood per category — every built-in category plus every custom
// name anyone typed under "Other". Uses the same cached summary as
// /api/durood/stats, so it adds no database reads.
//
// Response: { total, categories: [{ type, total, submissions, custom }] }
const LIVE_TTL_SECONDS = envSeconds('STATS_CACHE_SECONDS', 5)

export async function GET() {
  try {
    const { value } = await cached('durood:summary', LIVE_TTL_SECONDS * 1000, getSummary)
    const stats = buildStats(value)
    return NextResponse.json(
      { total: stats.total, categories: stats.categories },
      { headers: liveCacheHeaders(LIVE_TTL_SECONDS) }
    )
  } catch (error) {
    console.error('Durood categories error:', error)
    return NextResponse.json({ error: 'Something went wrong loading categories.' }, { status: 500 })
  }
}
