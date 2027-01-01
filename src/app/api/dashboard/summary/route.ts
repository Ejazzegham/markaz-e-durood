import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/firestore'
import { getSummary } from '@/lib/durood/stats'
import { cached, cacheHeaders } from '@/lib/cache/ttlCache'

export const dynamic = 'force-dynamic'

// Counting contributors has to read every send, so it runs at most once an hour.
// The totals come from the one summary document and stay up to date.
async function slowCounts() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const db = getDb()
  const [approvedSnap, ...counts] = await Promise.all([
    db.collection('duroodSubmissions').where('status', '==', 'APPROVED').select('isAnonymous', 'userName', 'createdAt').get(),
    db.collection('bookResources').count().get(),
    db.collection('naats').count().get(),
    db.collection('bayans').count().get(),
    db.collection('audioResources').count().get(),
    db.collection('videoResources').count().get(),
    db.collection('galleryImages').count().get(),
    db.collection('blogPosts').where('isPublished', '==', true).count().get(),
    db.collection('news').where('isPublished', '==', true).count().get(),
    db.collection('faqs').where('isActive', '==', true).count().get(),
  ])

  const contributors = new Set<string>()
  const contributorsThisWeek = new Set<string>()
  for (const doc of approvedSnap.docs) {
    const d = doc.data()
    if (d.isAnonymous) continue
    contributors.add(d.userName)
    if (d.createdAt?.toDate() >= sevenDaysAgo) contributorsThisWeek.add(d.userName)
  }

  return {
    totalResources: counts.reduce((sum, c) => sum + c.data().count, 0),
    totalContributors: contributors.size,
    contributorsThisWeek: contributorsThisWeek.size,
  }
}

export async function GET() {
  try {
    const [summary, slow] = await Promise.all([
      cached('durood:summary', 60 * 1000, getSummary),
      cached('dashboard:counts', 60 * 60 * 1000, slowCounts),
    ])
    return NextResponse.json(
      { totalDurood: summary.value.total, totalSubmissions: summary.value.totalSubmissions, ...slow.value },
      { headers: cacheHeaders(300) }
    )
  } catch (error) {
    console.error('Dashboard summary error:', error)
    return NextResponse.json({ error: 'Something went wrong loading the dashboard.' }, { status: 500 })
  }
}
