import { NextRequest, NextResponse } from 'next/server'
import { adminModels, isValidModelKey } from '@/lib/admin/models'

export const dynamic = 'force-dynamic'

// Read-only, unauthenticated — used by public profile pages (Naat Khawan,
// Qari-e-Quran, Naqabat) to load a single performer's details by id.
export async function GET(
  request: NextRequest,
  { params }: { params: { model: string; id: string } }
) {
  if (!isValidModelKey(params.model)) {
    return NextResponse.json({ error: 'Unknown content type' }, { status: 404 })
  }

  const config = adminModels[params.model]
  const item = await config.delegate.findUnique(params.id)

  // drafts and unanswered questions stay private
  const hidden =
    ((params.model === 'blog' || params.model === 'news') && item?.isPublished !== true) ||
    (params.model === 'faq' && item?.isActive !== true)

  if (!item || hidden) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return NextResponse.json({ item })
}
