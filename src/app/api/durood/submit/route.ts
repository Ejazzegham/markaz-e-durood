import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { Timestamp } from 'firebase-admin/firestore'
import { getDb } from '@/lib/db/firestore'
import { USER_COOKIE_NAME, verifyAdminToken } from '@/lib/auth/jwt'
import { geolocateIp } from '@/lib/geo/ipGeolocate'
import { primeCache } from '@/lib/cache/ttlCache'
import { buildStats, recordSubmission } from '@/lib/durood/stats'

const submitSchema = z.object({
  userName: z.string().trim().min(1).max(60).optional(),
  duroodCount: z.number().int().min(1).max(100000000), // 10 crore per send
  duroodType: z.string().trim().max(60).optional(),
  isAnonymous: z.boolean().optional(),
  // Sent by the offline queue: a unique id per send, and when it was recited.
  clientId: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/).optional(),
  recitedAt: z.number().int().positive().optional(),
})

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) return forwardedFor.split(',')[0].trim()
  return request.headers.get('x-real-ip') || 'unknown'
}

export async function POST(request: NextRequest) {
  try {
    // Submitting Durood works for both guests and signed-in members. If a
    // valid session cookie is present we attach the submission to that
    // account (so it shows up in the member's dashboard history); if not,
    // we still accept the submission under whatever name the visitor typed
    // (or "Anonymous") so no one is forced to register first.
    const userToken = request.cookies.get(USER_COOKIE_NAME)?.value
    const userPayload = userToken ? await verifyAdminToken(userToken) : null

    const body = await request.json()
    const parsed = submitSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please enter a valid count (1 to 100,000,000) and try again.' },
        { status: 400 }
      )
    }

    // Guests must give a name unless they're submitting anonymously — a
    // signed-in member can leave it blank and we'll fall back to their
    // account name instead.
    if (!userPayload && parsed.data.isAnonymous === false && !parsed.data.userName) {
      return NextResponse.json(
        { error: 'Please enter your name, or choose to submit anonymously.' },
        { status: 400 }
      )
    }

    const ipAddress = getClientIp(request)
    const db = getDb()
    const submissions = db.collection('duroodSubmissions')

    // A retry of a send that was already saved (the reply got lost on a weak
    // connection): report success without counting it again.
    const { clientId, recitedAt } = parsed.data
    const docRef = clientId ? submissions.doc(`c_${clientId}`) : submissions.doc()
    if (clientId && (await docRef.get()).exists) {
      return NextResponse.json({ duplicate: true }, { status: 200 })
    }

    // Approximate place (city/country) for the "Recent Durood" list. Starts
    // now and runs alongside the abuse check below, so it adds no waiting.
    // Never lets a slow or failed lookup hold up or break the submission.
    const geoPromise = Promise.race([
      geolocateIp(ipAddress),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
    ]).catch(() => null)

    // Lightweight abuse guard: block rapid-fire repeat submissions from the
    // same IP rather than requiring a full account/login system.
    const threeSecondsAgo = Timestamp.fromDate(new Date(Date.now() - 3000))
    const recentSnap = await submissions
      .where('ipAddress', '==', ipAddress)
      .where('createdAt', '>=', threeSecondsAgo)
      .limit(1)
      .get()
    if (!recentSnap.empty) {
      return NextResponse.json(
        { error: 'Please wait a moment before submitting again.' },
        { status: 429 }
      )
    }

    const isAnonymous = parsed.data.isAnonymous ?? !(parsed.data.userName || userPayload?.name)
    // The display name respects "submit anonymously" for public listings,
    // but for signed-in members we still tag every submission with their
    // real userId below so they can see their own full history in their
    // dashboard even when the public-facing name is "Anonymous".
    const userName = isAnonymous
      ? 'Anonymous'
      : (parsed.data.userName as string) || userPayload?.name || 'Anonymous'

    const geo = await geoPromise

    const now = new Date()
    const data = {
      userId: userPayload?.userId ?? null,
      userName,
      duroodCount: parsed.data.duroodCount,
      duroodType: parsed.data.duroodType || 'General',
      isAnonymous,
      ipAddress,
      city: geo?.city || '',
      country: geo?.country || '',
      status: 'APPROVED', // auto-approved so the counter updates immediately
      // createdAt is when it reached the server (totals count it on that day);
      // recitedAt keeps the time it was made on the device.
      recitedAt: recitedAt && recitedAt <= now.getTime() ? new Date(recitedAt) : now,
      createdAt: now,
      updatedAt: now,
    }
    try {
      await docRef.create(data) // fails if this clientId was saved meanwhile
    } catch (err) {
      if ((err as { code?: number }).code === 6) {
        return NextResponse.json({ duplicate: true }, { status: 200 })
      }
      throw err
    }

    // Update the running totals right away, so the counter, leaderboards and
    // "Recent Durood" list all show this send instantly. The submission is
    // already saved at this point, so if this step ever fails the Durood is
    // not lost — the totals just get repaired on the next rebuild.
    let stats = null
    let recent = null
    try {
      const summary = await recordSubmission({
        userName,
        duroodCount: data.duroodCount,
        duroodType: data.duroodType,
        isAnonymous,
        createdAt: now,
        city: data.city,
        country: data.country,
      })
      primeCache('durood:summary', summary)
      stats = buildStats(summary)
      recent = summary.recent
    } catch (aggErr) {
      console.error('Durood totals update failed (submission itself was saved):', aggErr)
    }

    // `stats` / `recent` let the page show the new numbers immediately,
    // without waiting for the next refresh.
    const { ipAddress: _ip, ...publicData } = data
    return NextResponse.json({ submission: { id: docRef.id, ...publicData }, stats, recent }, { status: 201 })
  } catch (error) {
    console.error('Durood submission error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
