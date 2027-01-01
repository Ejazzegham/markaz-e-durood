import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db/firestore'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request)
  if (admin instanceof NextResponse) return admin

  try {
    const snap = await getDb().collection('contactMessages').orderBy('createdAt', 'desc').limit(200).get()
    const items = snap.docs.map((doc) => {
      const d = doc.data()
      return { id: doc.id, name: d.name, email: d.email, subject: d.subject, message: d.message, createdAt: d.createdAt?.toDate?.() ?? null }
    })
    return NextResponse.json({ items })
  } catch (error) {
    console.error('Messages load error:', error)
    return NextResponse.json({ error: 'Could not load the messages.' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdmin(request)
  if (admin instanceof NextResponse) return admin

  const id = request.nextUrl.searchParams.get('id')
  if (!id || id.includes('/')) return NextResponse.json({ error: 'Missing message id.' }, { status: 400 })
  try {
    await getDb().collection('contactMessages').doc(id).delete()
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Message delete error:', error)
    return NextResponse.json({ error: 'Could not delete the message.' }, { status: 500 })
  }
}
