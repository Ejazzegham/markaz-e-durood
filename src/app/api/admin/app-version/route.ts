import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db/firestore'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request)
  if (admin instanceof NextResponse) return admin
  const { latest } = await request.json().catch(() => ({}))
  if (!/^\d+\.\d+\.\d+$/.test(String(latest || ''))) {
    return NextResponse.json({ error: 'Write the version like 1.5.0' }, { status: 400 })
  }
  await getDb().collection('meta').doc('appVersion').set({ latest, updatedAt: new Date() })
  return NextResponse.json({ ok: true })
}
