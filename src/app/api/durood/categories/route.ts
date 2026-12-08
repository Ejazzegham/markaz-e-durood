import { NextResponse } from 'next/server'
import { cached, cacheHeaders, envSeconds } from '@/lib/cache/ttlCache'
import { computeStats } from '@/lib/durood/stats'

export const dynamic = 'force-dynamic'

// Total Durood per category — every built-in category plus every custom
// name anyone typed under "Other". Built from the same cached stats as
// /api/durood/stats (same cache key), so it adds no database reads.
//
// Response: { total, categories: [{ type, total, submissions, custom }] }
const STATS_TTL_SECONDS = envSeconds('STATS_CACHE_SECONDS', 300)

export async function GET() {
  try {
    const { value } = await cached('durood:stats', STATS_TTL_SECONDS * 1000, computeStats)
    return NextResponse.json(
      { total: value.total, categories: value.categories },
      { headers: cacheHeaders(STATS_TTL_SECONDS) }
    )
  } catch (error) {
    console.error('Durood categories error:', error)
    return NextResponse.json({ error: 'Something went wrong loading categories.' }, { status: 500 })
  }
}
