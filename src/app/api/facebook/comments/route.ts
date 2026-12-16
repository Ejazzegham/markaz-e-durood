import { NextRequest, NextResponse } from 'next/server'
import { fetchPostComments } from '@/lib/facebook/api'

export async function GET(req: NextRequest) {
  const postId = req.nextUrl.searchParams.get('postId')
  const after = req.nextUrl.searchParams.get('after') || undefined
  if (!postId) {
    return NextResponse.json({ error: 'missing_post_id' }, { status: 400 })
  }
  try {
    return NextResponse.json(await fetchPostComments(postId, after))
  } catch (err) {
    console.error('Facebook comments fetch failed:', err)
    return NextResponse.json({ error: 'fetch_failed' }, { status: 502 })
  }
}
