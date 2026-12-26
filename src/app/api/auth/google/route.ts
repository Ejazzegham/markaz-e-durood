import { randomBytes } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/** Sends the visitor to Google's sign-in screen. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId) return NextResponse.redirect(`${origin}/account/login?error=google`)

  // The mobile app sends the hash of a secret it keeps (see google/exchange)
  const challenge = searchParams.get('challenge') || ''
  const app = /^[0-9a-f]{64}$/.test(challenge) ? challenge : undefined

  const state = randomBytes(24).toString('hex')
  // Only allow a page on this website as the return address
  const from = searchParams.get('from') || '/'
  const safeFrom = /^\/(?![\/\\])[\w\-./?=&%]*$/.test(from) ? from : '/'

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  }).toString()

  const response = NextResponse.redirect(url)
  response.cookies.set('google_oauth', JSON.stringify({ state, from: safeFrom, app }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth/google',
    maxAge: 600,
  })
  return response
}
