import { randomBytes } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getDb } from '@/lib/db/firestore'
import { signAdminToken, USER_COOKIE_NAME } from '@/lib/auth/jwt'
import { APP_REDIRECT, signAppCode } from '@/lib/auth/appCode'

export const dynamic = 'force-dynamic'

/** Google sends the visitor back here: find or create the account, then sign in. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl
  let app: string | undefined
  const fail = (reason = 'google') =>
    NextResponse.redirect(app ? `${APP_REDIRECT}?error=${reason}` : `${origin}/account/login?error=${reason}`)

  try {
    const saved = JSON.parse(request.cookies.get('google_oauth')?.value || '{}')
    app = saved.app
    const code = searchParams.get('code')
    if (!code || !saved.state || searchParams.get('state') !== saved.state) return fail()

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID || '',
        client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
      cache: 'no-store',
    })
    if (!tokenRes.ok) return fail()
    const { access_token } = await tokenRes.json()

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` },
      cache: 'no-store',
    })
    if (!profileRes.ok) return fail()
    const profile = await profileRes.json()
    if (!profile.sub || !profile.email || !profile.email_verified) return fail()

    const email = String(profile.email).trim().toLowerCase()
    const name = String(profile.name || email.split('@')[0]).trim()
    const users = getDb().collection('users')
    const snap = await users.where('email', '==', email).limit(1).get()
    const doc = snap.docs[0]
    // A random password nobody knows. "Forgot Password" can set a real one.
    const newPassword = () => bcrypt.hash(randomBytes(32).toString('hex'), 10)
    const now = new Date()

    let user: { id: string; name: string; email: string; role: string }
    if (doc) {
      const data = doc.data() as any
      if (!data.isActive) return fail()
      if (data.googleId !== profile.sub) {
        // Link only where Google is in charge of the address (Gmail or Workspace)
        if (data.googleId || !(email.endsWith('@gmail.com') || profile.hd)) return fail('google-password')
        // Sign-up never checked who owns the email, so retire the old password
        await doc.ref.update({ googleId: profile.sub, password: await newPassword(), updatedAt: now })
      }
      user = { id: doc.id, name: data.name, email, role: data.role }
    } else {
      const ref = await users.add({
        name,
        email,
        password: await newPassword(),
        googleId: profile.sub,
        role: 'USER',
        isActive: true,
        totalSubmissions: 0,
        createdAt: now,
        updatedAt: now,
      })
      user = { id: ref.id, name, email, role: 'USER' }
    }

    if (app) {
      const handover = NextResponse.redirect(`${APP_REDIRECT}?code=${await signAppCode(user.id, app)}`)
      handover.cookies.set('google_oauth', '', { path: '/api/auth/google', maxAge: 0 })
      return handover
    }

    const token = await signAdminToken({ userId: user.id, email, name: user.name, role: user.role as any }, '30d')
    const response = NextResponse.redirect(new URL(saved.from || '/', origin))
    response.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    })
    response.cookies.set('google_oauth', '', { path: '/api/auth/google', maxAge: 0 })
    return response
  } catch (error) {
    console.error('Google sign-in error:', error)
    return fail()
  }
}
