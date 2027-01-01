import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { allow, clientIp, tooMany } from '@/lib/security/rateLimit'
import { getDb } from '@/lib/db/firestore'
import { claimEmail, findUserByEmail, releaseEmail } from '@/lib/members/email'
import { saveMemberLocation } from '@/lib/members/location'
import { signAdminToken, USER_COOKIE_NAME } from '@/lib/auth/jwt'

export async function POST(request: NextRequest) {
  try {
    const { name, email, password, confirmPassword } = await request.json()

    if (!name || !email || !password || !confirmPassword) {
      return NextResponse.json({ error: 'Please fill in all fields.' }, { status: 400 })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 })
    }

    if (password !== confirmPassword) {
      return NextResponse.json({ error: 'Passwords do not match.' }, { status: 400 })
    }

    if (!(await allow(`register:${clientIp(request)}`, 10, 3600))) return tooMany()

    const db = getDb()
    const users = db.collection('users')
    const normalizedEmail = String(email).trim().toLowerCase()

    const taken = () =>
      NextResponse.json({ error: 'An account with this email already exists. Please sign in.' }, { status: 409 })
    if (await findUserByEmail(normalizedEmail)) return taken()

    const hashedPassword = await bcrypt.hash(password, 10)
    const now = new Date()

    const ref = users.doc()
    // reserve the email first: of two sign-ups at the same moment only one gets it
    if (!(await claimEmail(normalizedEmail, ref.id))) return taken()
    await ref.set({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'USER',
      isActive: true,
      totalSubmissions: 0,
      createdAt: now,
      updatedAt: now,
    }).catch(async (error) => {
      await releaseEmail(normalizedEmail, ref.id)
      throw error
    })
    await saveMemberLocation(ref.id, clientIp(request))

    const token = await signAdminToken({
      userId: ref.id,
      email: normalizedEmail,
      name: String(name).trim(),
      role: 'USER',
    })

    const response = NextResponse.json({
      user: { id: ref.id, name: String(name).trim(), email: normalizedEmail, role: 'USER' },
    })

    response.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    return response
  } catch (error) {
    console.error('Register error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
