import { NextResponse } from 'next/server'
import { cached, liveCacheHeaders, envSeconds } from '@/lib/cache/ttlCache'
import { getSummary } from '@/lib/durood/stats'

export const dynamic = 'force-dynamic'

// The latest Durood sent, newest first, for the "Recent Durood" list.
// Comes from the same cached summary as /api/durood/stats (no extra reads).
// No IP address or account id is ever returned — only the display name (or
// "Anonymous"), count, category, time and the city/country looked up when
// the Durood was sent.
//
// Response: { recent: [{ name, count, type, createdAt, city, country }] }
const LIVE_TTL_SECONDS = envSeconds('STATS_CACHE_SECONDS', 5)

export async function GET() {
  try {
    const { value } = await cached('durood:summary', LIVE_TTL_SECONDS * 1000, getSummary)
    return NextResponse.json({ recent: value.recent || [] }, { headers: liveCacheHeaders(LIVE_TTL_SECONDS) })
  } catch (error) {
    console.error('Durood recent error:', error)
    return NextResponse.json({ error: 'Something went wrong loading recent Durood.' }, { status: 500 })
  }
}
