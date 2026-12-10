import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { rebuildAggregates } from '@/lib/durood/stats'
import { primeCache } from '@/lib/cache/ttlCache'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Admin only. Recalculates the live Durood totals (counter, leaderboards,
// categories, recent list) from every saved submission. Normally you never
// need this — it runs by itself the first time — but it is the repair button
// if numbers ever look wrong (e.g. after editing or deleting submissions
// directly in the Firebase console).
//
// Use it by being logged in to /admin and opening your browser console:
//   fetch('/api/admin/durood/rebuild', { method: 'POST' }).then(r => r.json()).then(console.log)
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request)
  if (auth instanceof NextResponse) return auth
  try {
    const summary = await rebuildAggregates()
    primeCache('durood:summary', summary)
    return NextResponse.json({ ok: true, total: summary.total, submissions: summary.totalSubmissions })
  } catch (error) {
    console.error('Durood rebuild error:', error)
    return NextResponse.json({ error: 'Rebuild failed.' }, { status: 500 })
  }
}
