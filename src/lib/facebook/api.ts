// ============================================================
// FACEBOOK GRAPH API — server-side helper
// ============================================================
// Runs on the server only (API routes) so the Page access token never
// reaches the browser. Fetches real posts from the Page and returns
// them in a simplified shape the UI can render as full-width custom
// cards — the only way to get a genuinely wide Facebook feed, since
// the free Page Plugin widget is hard-capped at 500px by Facebook
// itself.
//
// Required env vars (see .env.example):
//   FACEBOOK_PAGE_ID            — the Page's numeric id
//   FACEBOOK_PAGE_ACCESS_TOKEN  — a long-lived Page access token
//                                 (does not expire under normal use —
//                                 see .env.example for how to get one)
// ============================================================

const GRAPH_API_BASE = 'https://graph.facebook.com/v26.0'

export interface FacebookPost {
  id: string
  message: string
  permalinkUrl: string
  createdTime: string
  image: string | null
  likeCount: number
  commentCount: number
  isVideo: boolean
  videoUrl: string | null
}

class FacebookConfigError extends Error {}

function getConfig() {
  const pageId = process.env.FACEBOOK_PAGE_ID
  const accessToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN
  if (!pageId || !accessToken) {
    throw new FacebookConfigError(
      'FACEBOOK_PAGE_ID / FACEBOOK_PAGE_ACCESS_TOKEN are not set — add them to your .env file to enable the live full-width Facebook feed.'
    )
  }
  return { pageId, accessToken }
}

export async function fetchPagePosts(limit = 12): Promise<FacebookPost[]> {
  const { pageId, accessToken } = getConfig()

  const fields = [
    'message',
    'permalink_url',
    'created_time',
    'full_picture',
    'attachments{media_type,url}',
    'likes.summary(true).limit(0)',
    'comments.summary(true).limit(0)',
  ].join(',')

  const url = `${GRAPH_API_BASE}/${pageId}/posts?fields=${fields}&limit=${limit}&access_token=${accessToken}`

  // Cache for 10 minutes — plenty "live" for a Page feed while keeping
  // us well inside Graph API rate limits.
  const res = await fetch(url, { next: { revalidate: 600 } })

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Facebook Graph API error (${res.status}): ${body}`)
  }

  const data = await res.json()

  const posts: FacebookPost[] = (data.data || [])
    // Skip posts with neither text nor an image — nothing to show.
    .filter((p: any) => p.message || p.full_picture)
    .map((p: any) => {
      const att = p.attachments?.data?.[0]
      const isVideo = typeof att?.media_type === 'string' && att.media_type.includes('video')
      return {
      id: p.id,
      message: p.message || '',
      permalinkUrl: p.permalink_url,
      createdTime: p.created_time,
      image: p.full_picture || null,
      likeCount: p.likes?.summary?.total_count ?? 0,
      commentCount: p.comments?.summary?.total_count ?? 0,
      isVideo,
      videoUrl: isVideo ? att.url || p.permalink_url : null,
      }
    })

  return posts
}

export interface FacebookComment {
  id: string
  author: string
  message: string
  createdTime: string
}

// One batch of comments (replies included) for a post on our own Page.
export async function fetchPostComments(postId: string, after?: string) {
  const { pageId, accessToken } = getConfig()

  // Never let visitors use our token to read anything except our Page's posts.
  const [owner, post, ...rest] = postId.split('_')
  if (owner !== pageId || !/^\d+$/.test(post ?? '') || rest.length) {
    throw new Error('Invalid post id')
  }

  const params = new URLSearchParams({
    fields: 'from{name},message,created_time',
    filter: 'stream',
    order: 'chronological',
    limit: '50',
    access_token: accessToken,
  })
  if (after) params.set('after', after)

  const res = await fetch(`${GRAPH_API_BASE}/${postId}/comments?${params}`, {
    next: { revalidate: 600 },
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Facebook Graph API error (${res.status}): ${body}`)
  }

  const data = await res.json()
  const comments: FacebookComment[] = (data.data || [])
    .filter((c: any) => c.message)
    .map((c: any) => ({
      id: c.id,
      author: c.from?.name || 'Facebook user',
      message: c.message,
      createdTime: c.created_time,
    }))

  return {
    comments,
    next: data.paging?.next ? (data.paging.cursors?.after as string) : null,
  }
}

export { FacebookConfigError }
