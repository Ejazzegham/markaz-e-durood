import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getDb } from '@/lib/db/firestore'
import { allow, clientIp, tooMany } from '@/lib/security/rateLimit'

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(120),
  subject: z.string().trim().min(1).max(150),
  message: z.string().trim().min(1).max(3000),
})

// Saves a Contact Us message. Only the admin can read it (/admin/messages).
export async function POST(request: NextRequest) {
  try {
    const parsed = schema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please check your details and try again.' }, { status: 400 })
    }
    if (!(await allow(`contact:${clientIp(request)}`, 5, 600))) return tooMany()
    await getDb().collection('contactMessages').add({ ...parsed.data, createdAt: new Date() })
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (error) {
    console.error('Contact message error:', error)
    return NextResponse.json({ error: 'Your message could not be sent. Please try again.' }, { status: 500 })
  }
}
