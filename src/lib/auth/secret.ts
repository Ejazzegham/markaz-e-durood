// The key that signs every login. In production it MUST come from JWT_SECRET:
// a fallback written in the source code would let anyone sign in as admin.
export function jwtSecret(suffix = ''): Uint8Array {
  const value = process.env.JWT_SECRET || (process.env.NODE_ENV !== 'production' ? 'local-development-only' : '')
  if (!value) throw new Error('JWT_SECRET is not set. Add it in Vercel > Settings > Environment Variables.')
  return new TextEncoder().encode(value + suffix)
}
