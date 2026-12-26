import { SignJWT, jwtVerify } from 'jose'

// A short-lived code that hands a Google sign-in from the phone's browser to the app.
// Signed with its own key, so it can never be used as a session cookie.
const key = new TextEncoder().encode(
  `${process.env.JWT_SECRET || 'markaz-e-durood-dev-secret-change-me'}:app-code`
)

export const APP_REDIRECT = 'markazedurood://auth'

export const signAppCode = (userId: string, challenge: string) =>
  new SignJWT({ userId, challenge })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('2m')
    .sign(key)

export async function readAppCode(code: string) {
  try {
    const { payload } = await jwtVerify(code, key)
    return payload as { userId: string; challenge: string }
  } catch {
    return null
  }
}
