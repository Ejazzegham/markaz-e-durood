import { createHash } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db/firestore'
import { signAdminToken, USER_COOKIE_NAME } from '@/lib/auth/jwt'
import { readAppCode } from '@/lib/auth/appCode'

export const dynamic = 'force-dynamic'

/** The app trades its one-time code (plus the secret only it knows) for a session. */
export async function POST(request: NextRequest) {
  try {
    const { code, verifier } = await request.json()
    const data = await readAppCode(String(code || ''))
    const hash = createHash('sha256').update(String(verifier || '')).digest('hex')
    const fail = () => NextResponse.json({ error: 'Google sign-in did not work. Please try again.' }, { status: 401 })
    if (!data || data.challenge !== hash) return fail()

    const doc = await getDb().collection('users').doc(data.userId).get()
    const found = doc.data() as any
    if (!found || !found.isActive) return fail()
    const user = { id: doc.id, name: found.name, email: found.email, role: found.role }

    const token = await signAdminToken({ userId: user.id, email: user.email, name: user.name, role: user.role }, '30d')
    const response = NextResponse.json({ user })
    response.cookies.set(USER_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    })
    return response
  } catch (error) {
    console.error('Google app sign-in error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
