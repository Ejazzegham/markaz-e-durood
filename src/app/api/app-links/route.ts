import { NextResponse } from 'next/server'
import { getAppLinks, DEFAULT_APP_LINKS, APP_LINKS_TTL_SECONDS } from '@/lib/appLinks'
import { cacheHeaders } from '@/lib/cache/ttlCache'

export const dynamic = 'force-dynamic'

// Public, read-only: the home page reads the download links from here.
export async function GET() {
  try {
    const links = await getAppLinks()
    return NextResponse.json({ links }, { headers: cacheHeaders(APP_LINKS_TTL_SECONDS) })
  } catch (error) {
    console.error('App links load error:', error)
    // Never leave the home page without buttons.
    return NextResponse.json({ links: DEFAULT_APP_LINKS })
  }
}
