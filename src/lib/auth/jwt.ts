import { SignJWT, jwtVerify } from 'jose'
import { jwtSecret } from './secret'

// Runs in both the Node.js API routes and the Edge middleware, so we use
// `jose` here rather than the `jsonwebtoken` package (which needs Node APIs
// that aren't available in the Edge runtime that middleware.ts runs on).


export interface AdminTokenPayload {
  userId: string
  email: string
  name: string
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN'
}

export async function signAdminToken(
  payload: AdminTokenPayload,
  expiresIn: string = '7d'
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(jwtSecret())
}

export async function verifyAdminToken(token: string): Promise<AdminTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecret())
    return payload as unknown as AdminTokenPayload
  } catch {
    return null
  }
}

export const ADMIN_COOKIE_NAME = 'med_admin_token'

// Separate cookie for regular site visitors (role USER) so a public login
// never overlaps with an admin session in the same browser.
export const USER_COOKIE_NAME = 'med_user_token'
