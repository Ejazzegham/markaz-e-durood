import { getDb } from '@/lib/db/firestore'
import { geolocateIp } from '@/lib/geo/ipGeolocate'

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
