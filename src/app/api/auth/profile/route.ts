import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getDb } from '@/lib/db/firestore'
import { claimEmail, emailKey, findUserByEmail, releaseEmail } from '@/lib/members/email'
import { signAdminToken, USER_COOKIE_NAME } from '@/lib/auth/jwt'
import { requireUser } from '@/lib/auth/requireUser'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function toIso(value: any): string | null {
  if (!value) return null
  const d = typeof value.toDate === 'function' ? value.toDate() : new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

// GET — the signed-in member's own profile (never includes the password hash).
export async function GET(request: NextRequest) {
  const auth = await requireUser(request)
  if (auth instanceof NextResponse) return auth

  const doc = await getDb().collection('users').doc(auth.userId).get()
  if (!doc.exists) {
    return NextResponse.json({ error: 'Account not found.' }, { status: 404 })
  }
  const u = doc.data() as any

  return NextResponse.json({
    user: {
      id: doc.id,
      name: u.name,
      email: u.email,
      role: u.role,
      totalSubmissions: u.totalSubmissions ?? 0,
      createdAt: toIso(u.createdAt),
    },
  })
}

// POST — update name and/or email. Changing the email needs the current password.
export async function POST(request: NextRequest) {
  try {
    const auth = await requireUser(request)
    if (auth instanceof NextResponse) return auth

    const body = await request.json()
    const db = getDb()
    const ref = db.collection('users').doc(auth.userId)
    const doc = await ref.get()
    if (!doc.exists) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 })
    }
    const current = doc.data() as any

    const update: Record<string, any> = {}

    if (body.name !== undefined) {
      const name = String(body.name).trim()
      if (name.length < 2) {
        return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 })
      }
      if (name.length > 80) {
        return NextResponse.json({ error: 'Name is too long.' }, { status: 400 })
      }
      if (name !== current.name) update.name = name
    }

    if (body.email !== undefined) {
      const email = String(body.email).trim().toLowerCase()
      if (!EMAIL_RE.test(email)) {
        return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
      }
      if (email !== current.email) {
        if (!body.currentPassword) {
          return NextResponse.json(
            { error: 'Enter your current password to change your email.' },
            { status: 400 }
          )
        }
        const ok = await bcrypt.compare(String(body.currentPassword), current.password)
        if (!ok) {
          return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 })
        }
        const other = await findUserByEmail(email)
        if ((other && other.id !== auth.userId) || !(await claimEmail(email, auth.userId))) {
          return NextResponse.json(
            { error: 'An account with this email already exists.' },
            { status: 409 }
          )
        }
        update.email = email
      }
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({
        user: { id: doc.id, name: current.name, email: current.email, role: current.role },
        unchanged: true,
      })
    }

    update.updatedAt = new Date()
    await ref.update(update)
    // the old address is free again (unless it is only a Gmail variation of the new one)
    if (update.email && emailKey(update.email) !== emailKey(current.email)) {
      await releaseEmail(current.email, auth.userId)
    }

    const user = {
      id: doc.id,
      name: update.name ?? current.name,
      email: update.email ?? current.email,
      role: current.role,
    }

    // The session token carries name + email, so re-issue it.
    const token = await signAdminToken({
      userId: doc.id,
      email: user.email,
      name: user.name,
      role: user.role,
    })
    const response = NextResponse.json({ user })
    response.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return response
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
