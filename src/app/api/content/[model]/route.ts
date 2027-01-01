import { ensureDuroods } from '@/lib/duroodPages'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { allow, clientIp, tooMany } from '@/lib/security/rateLimit'
import { ensureBooks } from '@/lib/books'
import { adminModels, isValidModelKey } from '@/lib/admin/models'
import { cached, cacheHeaders, envSeconds } from '@/lib/cache/ttlCache'

export const dynamic = 'force-dynamic'

const CONTENT_TTL_SECONDS = envSeconds('CONTENT_CACHE_SECONDS', 180)

function normalizeName(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

// Read-only, unauthenticated — this is what the public pages fetch from.
// Only ever returns content that's meant to be public (published/active).
export async function GET(
  request: NextRequest,
  { params }: { params: { model: string } }
) {
  if (!isValidModelKey(params.model)) {
    return NextResponse.json({ error: 'Unknown content type' }, { status: 404 })
  }

  const config = adminModels[params.model]

  const where: Record<string, any> =
    params.model === 'blog' || params.model === 'news'
      ? { isPublished: true }
      : params.model === 'faq'
      ? { isActive: true }
      : {}

  // Cached so the same list isn't re-read from Firestore for every visitor.
  let items: any[]
  try {
    if (params.model === 'books') await ensureBooks()
  if (params.model === 'duroods') await ensureDuroods()
    const result = await cached(`content:${params.model}`, CONTENT_TTL_SECONDS * 1000, () =>
      config.delegate.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      })
    )
    items = result.value as any[]
  } catch (error) {
    console.error(`Content load error (${params.model}):`, error)
    return NextResponse.json({ error: 'Content is temporarily unavailable.' }, { status: 503 })
  }

  // Lets a performer's page (Naat Khawan / Qari-e-Quran / Naqabat) pull just
  // that person's items, e.g. /api/content/naat?person=Some+Name
  //
  // This is matched in-memory (not as a Firestore `where` clause) and
  // normalized — trimmed, case-insensitive, and collapsing extra spaces —
  // because the admin panel and the profile page are two separate free-text
  // entries of the same name. A Firestore `==` query is byte-exact, so
  // something as small as "Qari Abdul Basit" vs "qari abdul basit " would
  // silently return zero results even though a person would call them the
  // same name.
  const personParam = request.nextUrl.searchParams.get('person')
  const filtered =
    personParam && config.personField
      ? items.filter(
          (item) => normalizeName(item[config.personField!]) === normalizeName(personParam)
        )
      : items

  return NextResponse.json({ items: filtered }, { headers: cacheHeaders(CONTENT_TTL_SECONDS) })
}

const publicFaqSubmissionSchema = z.object({
  question: z.string().min(5).max(1000),
  category: z.string().min(1).max(50).optional(),
})

// The only public write in this route: visitors can submit a new question
// on the Ask & Learn page. It's saved as unanswered/unpublished until an
// admin adds a real answer, so nothing fake ever shows up on the public FAQ.
export async function POST(
  request: NextRequest,
  { params }: { params: { model: string } }
) {
  if (params.model !== 'faq') {
    return NextResponse.json({ error: 'This content type does not accept public submissions' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const parsed = publicFaqSubmissionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please enter a valid question.' }, { status: 400 })
    }
    if (!(await allow(`ask:${clientIp(request)}`, 5, 600))) return tooMany()

    const { collection } = await import('@/lib/db/collection')
    const created = await collection('faqs').create({
      data: {
        question: parsed.data.question,
        category: parsed.data.category || 'General',
        answer: '',
        isActive: false, // stays hidden until an admin answers and publishes it
      },
    })

    return NextResponse.json({ item: created }, { status: 201 })
  } catch (error) {
    console.error('FAQ submission error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
