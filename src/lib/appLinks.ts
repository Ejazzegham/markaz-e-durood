import { getDb } from '@/lib/db/firestore'
import { cached, primeCache, envSeconds } from '@/lib/cache/ttlCache'

// Download links shown in the "Get the App" box on the home page and edited
// from Admin → App Links. Stored as one Firestore document.

export interface AppLinks {
  playStoreUrl: string
  iosUrl: string
  desktopUrl: string
  msStoreUrl: string
}

// Used until the admin saves something, and as a fallback if Firestore is
// unreachable, so the home page always has working buttons.
export const DEFAULT_APP_LINKS: AppLinks = {
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.markazedurood.app&pli=1',
  iosUrl: '', // empty = "Coming Soon" badge
  desktopUrl:
    'https://github.com/Ejazzegham/markaz-e-durood/releases/download/v1.0.0/Markaz.e.Durood.Setup.1.0.0.exe',
  msStoreUrl: '', // empty = "Coming Soon" badge
}

const CACHE_KEY = 'site:app-links'
export const APP_LINKS_TTL_SECONDS = envSeconds('APP_LINKS_CACHE_SECONDS', 60)

const DOC_PATH = { collection: 'siteSettings', id: 'appLinks' }

export function isValidLinkOrEmpty(value: string): boolean {
  if (value === '') return true
  try {
    const u = new URL(value)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

function clean(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value.trim() : fallback
}

export async function getAppLinks(): Promise<AppLinks> {
  const { value } = await cached(CACHE_KEY, APP_LINKS_TTL_SECONDS * 1000, async () => {
    const snap = await getDb().collection(DOC_PATH.collection).doc(DOC_PATH.id).get()
    if (!snap.exists) return DEFAULT_APP_LINKS
    const d = snap.data() || {}
    return {
      playStoreUrl: clean(d.playStoreUrl, DEFAULT_APP_LINKS.playStoreUrl),
      iosUrl: clean(d.iosUrl, DEFAULT_APP_LINKS.iosUrl),
      desktopUrl: clean(d.desktopUrl, DEFAULT_APP_LINKS.desktopUrl),
      msStoreUrl: clean(d.msStoreUrl, DEFAULT_APP_LINKS.msStoreUrl),
    } as AppLinks
  })
  return value
}

export async function saveAppLinks(links: AppLinks): Promise<AppLinks> {
  await getDb()
    .collection(DOC_PATH.collection)
    .doc(DOC_PATH.id)
    .set({ ...links, updatedAt: new Date() }, { merge: true })
  primeCache(CACHE_KEY, links)
  return links
}
