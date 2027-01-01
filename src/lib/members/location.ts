import { getDb } from '@/lib/db/firestore'
import { geolocateIp, type GeoResult } from '@/lib/geo/ipGeolocate'

/** Saves a member's city and country (once) for the Members map. Never blocks sign-in. */
export async function saveMemberLocation(userId: string, ip: string) {
  try {
    const ref = getDb().collection('users').doc(userId)
    if ((await ref.get()).data()?.countryCode) return
    const geo = await geolocateIp(ip)
    if (geo) await ref.update({ ...geo })
  } catch (error) {
    console.error('Member location error:', error)
  }
}

/**
 * Members who joined before locations were saved: take the place from their
 * latest Durood send. Does 20 members per run, and each member only once.
 */
export async function fillMissingLocations(members: { id: string; data: () => any }[]) {
  const db = getDb()
  const found = new Map<string, GeoResult>()
  const todo = members.filter((m) => !m.data().countryCode && !m.data().locationChecked).slice(0, 20)
  await Promise.all(
    todo.map(async (member) => {
      try {
        const sends = await db.collection('duroodSubmissions').where('userId', '==', member.id).select('ipAddress', 'createdAt').get()
        const latest = sends.docs
          .map((d) => d.data())
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))[0]
        const geo = latest?.ipAddress ? await geolocateIp(latest.ipAddress) : null
        if (latest?.ipAddress && !geo) return // lookup failed: try again later
        await db.collection('users').doc(member.id).update({ ...geo, locationChecked: true })
        if (geo) found.set(member.id, geo)
      } catch (error) {
        console.error('Member location fill error:', error)
      }
    })
  )
  return found
}
