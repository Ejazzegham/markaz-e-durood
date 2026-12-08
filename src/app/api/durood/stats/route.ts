import { NextResponse } from 'next/server'
import { cached, cacheHeaders, envSeconds } from '@/lib/cache/ttlCache'
import { computeStats } from '@/lib/durood/stats'

// Without this, Next.js treats a GET route with no dynamic APIs as static
// and caches the response at build time — so the counter would freeze at
// whatever it was when you last deployed instead of reflecting new
// submissions.
export const dynamic = 'force-dynamic'

// Cached for a few minutes (override with STATS_CACHE_SECONDS in Vercel).
// /api/durood/categories shares this exact cache entry, so asking for the
// category totals costs no extra database reads.
const STATS_TTL_SECONDS = envSeconds('STATS_CACHE_SECONDS', 300)

export async function GET() {
  try {
    const { value } = await cached('durood:stats', STATS_TTL_SECONDS * 1000, computeStats)
    return NextResponse.json(value, { headers: cacheHeaders(STATS_TTL_SECONDS) })
  } catch (error) {
    console.error('Durood stats error:', error)
    return NextResponse.json({ error: 'Something went wrong loading stats.' }, { status: 500 })
  }
}
