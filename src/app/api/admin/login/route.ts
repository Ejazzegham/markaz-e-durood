import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { allow, clientIp, tooMany } from '@/lib/security/rateLimit'
import { getDb } from '@/lib/db/firestore'
import { signAdminToken, ADMIN_COOKIE_NAME } from '@/lib/auth/jwt'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const ip = clientIp(request)
    if (!(await allow(`admin-login-ip:${ip}`, 30, 900)) || !(await allow(`admin-login:${ip}:${String(email).toLowerCase()}`, 8, 900))) {
      return tooMany()
    }

    const snap = await getDb().collection('users').where('email', '==', email).limit(1).get()
    const doc = snap.docs[0]
    const user = doc ? { id: doc.id, ...doc.data() } as any : null

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'This account does not have admin access' }, { status: 403 })
    }

    const passwordMatches = await bcrypt.compare(password, user.password)
    if (!passwordMatches) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    const token = await signAdminToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    })

    const response = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    })

    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    return response
  } catch (error) {
    console.error('Admin login error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
