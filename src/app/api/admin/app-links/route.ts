import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { getAppLinks, saveAppLinks, isValidLinkOrEmpty, AppLinks } from '@/lib/appLinks'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request)
  if (admin instanceof NextResponse) return admin

  try {
    return NextResponse.json({ links: await getAppLinks() })
  } catch (error) {
    console.error('Admin app links load error:', error)
    return NextResponse.json({ error: 'Could not load the links.' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const admin = await requireAdmin(request)
  if (admin instanceof NextResponse) return admin

  try {
    const body = await request.json()
    const links: AppLinks = {
      playStoreUrl: String(body.playStoreUrl ?? '').trim(),
      iosUrl: String(body.iosUrl ?? '').trim(),
      desktopUrl: String(body.desktopUrl ?? '').trim(),
      msStoreUrl: String(body.msStoreUrl ?? '').trim(),
    }

    const labels: Record<keyof AppLinks, string> = {
      playStoreUrl: 'Google Play link',
      iosUrl: 'iOS App Store link',
      desktopUrl: 'Desktop software link',
      msStoreUrl: 'Microsoft Store link',
    }
    for (const key of Object.keys(links) as (keyof AppLinks)[]) {
      if (!isValidLinkOrEmpty(links[key])) {
        return NextResponse.json(
          { error: `${labels[key]} must be a full link starting with https://` },
          { status: 400 }
        )
      }
    }

    await saveAppLinks(links)
    return NextResponse.json({ links })
  } catch (error) {
    console.error('Admin app links save error:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
