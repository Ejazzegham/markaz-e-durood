import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/firestore'
import { cached, cacheHeaders, envSeconds } from '@/lib/cache/ttlCache'
import { canonicalDuroodCategory } from '@/constants/duroodCategories'

export const dynamic = 'force-dynamic'

// The latest Durood sent, newest first, for the "Recent Durood" list.
//
// This reads only the newest few dozen documents (not the whole
// collection), so it is cheap and can refresh much more often than the
// full stats. No IP address or account id is ever returned — only the
// display name (or "Anonymous"), count, category, time and the city/country
// that was looked up when the Durood was sent.
//
// Response: { recent: [{ name, count, type, createdAt, city, country }] }
const RECENT_TTL_SECONDS = envSeconds('RECENT_CACHE_SECONDS', 20)
const LIMIT = 20

async function loadRecent() {
  const snap = await getDb()
    .collection('duroodSubmissions')
    .orderBy('createdAt', 'desc')
    .limit(LIMIT * 2) // a few extra, in case some are not approved
    .get()

  return snap.docs
    .map((doc) => doc.data())
    .filter((d) => d.status === 'APPROVED' && d.createdAt?.toDate)
    .slice(0, LIMIT)
    .map((d) => ({
      name: d.isAnonymous || !d.userName ? 'Anonymous' : String(d.userName),
      count: Number(d.duroodCount) || 0,
      type: canonicalDuroodCategory(d.duroodType || 'General'),
      createdAt: (d.createdAt.toDate() as Date).toISOString(),
      city: d.city ? String(d.city) : '',
      country: d.country ? String(d.country) : '',
    }))
}

export async function GET() {
  try {
    const { value } = await cached('durood:recent', RECENT_TTL_SECONDS * 1000, loadRecent)
    return NextResponse.json({ recent: value }, { headers: cacheHeaders(RECENT_TTL_SECONDS) })
  } catch (error) {
    console.error('Durood recent error:', error)
    return NextResponse.json({ error: 'Something went wrong loading recent Durood.' }, { status: 500 })
  }
}
