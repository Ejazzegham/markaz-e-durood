import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getDb } from '@/lib/db/firestore'
import { requireUser } from '@/lib/auth/requireUser'

export async function POST(request: NextRequest) {
  try {
    const auth = await requireUser(request)
    if (auth instanceof NextResponse) return auth

    const { currentPassword, newPassword, confirmPassword } = await request.json()

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json({ error: 'Please fill in all fields.' }, { status: 400 })
    }
    if (String(newPassword).length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters.' },
        { status: 400 }
      )
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: 'New passwords do not match.' }, { status: 400 })
    }
    if (newPassword === currentPassword) {
      return NextResponse.json(
        { error: 'New password must be different from the current one.' },
        { status: 400 }
      )
    }

    const ref = getDb().collection('users').doc(auth.userId)
    const doc = await ref.get()
    if (!doc.exists) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 })
    }

    const ok = await bcrypt.compare(String(currentPassword), (doc.data() as any).password)
    if (!ok) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 })
    }

    await ref.update({
      password: await bcrypt.hash(String(newPassword), 10),
      updatedAt: new Date(),
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Change password error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
