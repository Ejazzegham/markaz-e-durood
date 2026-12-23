import { getDb } from './db/firestore'
import { SITE_DUROODS } from '@/data/duroodList'

let done = false

// Adds the site's duroods to the database once, so the admin can edit them.
export async function ensureDuroods() {
  if (done) return
  const db = getDb()
  const flag = db.collection('meta').doc('siteDuroods')
  await db.runTransaction(async (tx) => {
    if ((await tx.get(flag)).exists) return
    const now = Date.now()
    SITE_DUROODS.forEach(({ id, ...item }, i) => {
      const at = new Date(now - i * 1000)
      tx.set(db.collection('duroodPages').doc(id), { ...item, createdAt: at, updatedAt: at })
    })
    tx.set(flag, { at: new Date() })
  })
  done = true
}
