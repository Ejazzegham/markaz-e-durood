import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db/firestore'
import { USER_COOKIE_NAME, verifyAdminToken } from '@/lib/auth/jwt'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(USER_COOKIE_NAME)?.value
    const payload = token ? await verifyAdminToken(token) : null

    if (!payload) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const db = getDb()
    const snap = await db
      .collection('duroodSubmissions')
      .where('userId', '==', payload.userId)
      .get() // sorted below, so no Firestore index is needed

    let totalCount = 0
    const newest = snap.docs
      .sort((a, b) => (b.data().createdAt?.toMillis?.() ?? 0) - (a.data().createdAt?.toMillis?.() ?? 0))
      .slice(0, 50)
    const submissions = newest.map((doc) => {
      const d = doc.data()
      totalCount += d.duroodCount || 0
      return {
        id: doc.id,
        duroodCount: d.duroodCount,
        duroodType: d.duroodType || 'General',
        isAnonymous: Boolean(d.isAnonymous),
        status: d.status,
        createdAt: d.createdAt?.toDate ? d.createdAt.toDate() : d.createdAt,
      }
    })

    return NextResponse.json({
      submissions,
      totalSubmissions: submissions.length,
      totalCount,
    })
  } catch (error) {
    console.error('My submissions error:', error)
    return NextResponse.json({ error: 'Something went wrong loading your history.' }, { status: 500 })
  }
}
