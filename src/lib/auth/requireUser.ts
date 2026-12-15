import { NextRequest, NextResponse } from 'next/server'
import { USER_COOKIE_NAME, verifyAdminToken, AdminTokenPayload } from './jwt'

/**
 * Verifies the signed-in *site member* cookie on an API request.
 * Returns the decoded token payload, or a 401 NextResponse to return
 * immediately when there is no valid session.
 */
export async function requireUser(
  request: NextRequest
): Promise<AdminTokenPayload | NextResponse> {
  const token = request.cookies.get(USER_COOKIE_NAME)?.value
  const payload = token ? await verifyAdminToken(token) : null

  if (!payload || !payload.userId) {
    return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })
  }

  return payload
}
