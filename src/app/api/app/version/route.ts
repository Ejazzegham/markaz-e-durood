import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/firestore'
import { cacheHeaders } from '@/lib/cache/ttlCache'

export const dynamic = 'force-dynamic'

// The app compares this with its own version to show "A new update is here".
export async function GET() {
  try {
    const latest = (await getDb().collection('meta').doc('appVersion').get()).data()?.latest || null
    return NextResponse.json({ latest }, { headers: cacheHeaders(300) })
  } catch (error) {
    console.error('App version error:', error)
    return NextResponse.json({ latest: null }, { status: 500 })
  }
}
