import { createHash } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db/firestore'

export function clientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) return forwardedFor.split(',')[0].trim()
  return request.headers.get('x-real-ip') || 'unknown'
}

/**
 * True if this try is allowed: at most `max` tries per key in each window.
 * Uses one small document per key, so it needs no Firestore index.
 */
export async function allow(key: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    const db = getDb()
    const id = createHash('sha256').update(key).digest('hex').slice(0, 32)
    const ref = db.collection('rateLimits').doc(id)
    return await db.runTransaction(async (tx) => {
      const data = (await tx.get(ref)).data()
      const now = Date.now()
      const fresh = !data || now - data.start >= windowSeconds * 1000
      const start: number = fresh ? now : data.start
      const count: number = fresh ? 0 : data.count
      if (count >= max) return false
      tx.set(ref, { start, count: count + 1, expireAt: new Date(start + windowSeconds * 1000) })
      return true
    })
  } catch (error) {
    console.error('Rate limit check failed:', error)
    return true // a problem here must never lock people out
  }
}

export const tooMany = () =>
  NextResponse.json({ error: 'Too many tries. Please wait a few minutes and try again.' }, { status: 429 })
