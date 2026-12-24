import { NextRequest, NextResponse } from 'next/server'
import { cached, liveCacheHeaders, envSeconds } from '@/lib/cache/ttlCache'
import { buildStats, getCategoryLeaderboard, getSummary } from '@/lib/durood/stats'

// Without this, Next.js treats a GET route with no dynamic APIs as static
// and caches the response at build time.
export const dynamic = 'force-dynamic'

// The numbers come from ONE small summary document that is updated every time
// someone sends Durood, so reading it is cheap and can be very fresh.
// Raise STATS_CACHE_SECONDS only if you ever need to save even more reads.
// /api/durood/categories and /api/durood/recent share this same cache entry.
const LIVE_TTL_SECONDS = envSeconds('STATS_CACHE_SECONDS', 5)

export async function GET(request: NextRequest) {
  try {
    const { value } = await cached('durood:summary', LIVE_TTL_SECONDS * 1000, getSummary)
    const stats = buildStats(value)
    // ?category=Surah Yaseen -> leaderboards for that category only
    const category = request.nextUrl.searchParams.get('category')?.trim().slice(0, 60)
    if (category) {
      const board = await cached(`durood:cat:${category}`, LIVE_TTL_SECONDS * 1000, () =>
        getCategoryLeaderboard(category)
      )
      return NextResponse.json(
        { leaderboard: board.value, categories: stats.categories },
        { headers: liveCacheHeaders(LIVE_TTL_SECONDS) }
      )
    }
    return NextResponse.json(stats, { headers: liveCacheHeaders(LIVE_TTL_SECONDS) })
  } catch (error) {
    console.error('Durood stats error:', error)
    return NextResponse.json({ error: 'Something went wrong loading stats.' }, { status: 500 })
  }
}
