import { createHash } from 'crypto'
import { getDb } from '@/lib/db/firestore'

// One email = one account. Gmail ignores dots and "+anything", so
// a.li@gmail.com, ali@gmail.com and ali+1@gmail.com are one inbox and one account.
export function emailKey(email: string): string {
  const clean = email.trim().toLowerCase()
  const [name, domain] = clean.split('@')
  if (domain !== 'gmail.com' && domain !== 'googlemail.com') return clean
  return `${name.split('+')[0].replace(/\./g, '')}@gmail.com`
}

// One document per email key. It makes two sign-ups at the same moment impossible.
const claimRef = (email: string) =>
  getDb().collection('userEmails').doc(createHash('sha256').update(emailKey(email)).digest('hex'))

// Accounts made before this change get their claim once.
async function ensureClaims() {
  const db = getDb()
  const flag = db.collection('meta').doc('emailClaims')
  if ((await flag.get()).exists) return
  const snap = await db.collection('users').select('email').get()
  for (const doc of snap.docs) {
    const email = doc.data().email
    if (!email) continue
    // create() fails if another account already holds it: the first one keeps it
    await claimRef(email).create({ userId: doc.id }).catch((e: any) => {
      if (e?.code !== 6) throw e
    })
  }
  await flag.set({ doneAt: new Date() })
}

/** The account that uses this email (or a Gmail variation of it), or null. */
export async function findUserByEmail(email: string) {
  const users = getDb().collection('users')
  const exact = await users.where('email', '==', email.trim().toLowerCase()).limit(1).get()
  if (!exact.empty) return exact.docs[0]
  await ensureClaims()
  const claim = (await claimRef(email).get()).data()
  if (!claim) return null
  const doc = await users.doc(claim.userId).get()
  return doc.exists && emailKey(doc.data()!.email) === emailKey(email) ? doc : null
}

/** Reserves the email for this account. False if another account has it. */
export async function claimEmail(email: string, userId: string): Promise<boolean> {
  await ensureClaims()
  const db = getDb()
  const ref = claimRef(email)
  return db.runTransaction(async (tx) => {
    const owner = (await tx.get(ref)).data()?.userId
    if (owner && owner !== userId) {
      // a claim left behind by a deleted account does not count
      const doc = await tx.get(db.collection('users').doc(owner))
      if (doc.exists && emailKey(doc.data()!.email) === emailKey(email)) return false
    }
    tx.set(ref, { userId })
    return true
  })
}

export async function releaseEmail(email: string, userId: string) {
  const ref = claimRef(email)
  if ((await ref.get()).data()?.userId === userId) await ref.delete()
}
