import { getDb } from './db/firestore'

const BOOKS = [
  { id: 'abyat', title: 'ابیاتِ باہوؒ', author: 'Sultan Bahu', category: 'Kalam', htmlUrl: '/books/abyat.html', pdfUrl: '/books/abyat.pdf', coverUrl: '/books/abyat.jpg' },
  { id: 'arkan-e-islam', title: 'ارکانِ اسلام', author: 'Markaz e Durood', category: 'Fiqh', htmlUrl: '/books/arkan-e-islam.html', pdfUrl: '/books/arkan-e-islam.pdf', coverUrl: '/books/arkan-e-islam.jpg' },
  { id: 'faizan-e-bahu', title: 'فیضانِ باہوؒ', author: 'Markaz e Durood', category: 'Tasawwuf', htmlUrl: '/books/faizan-e-bahu.html', pdfUrl: '/books/faizan-e-bahu.pdf', coverUrl: '/books/faizan-e-bahu.jpg' },
  { id: 'ghusl', title: 'غُسل کا طریقہ', author: 'Markaz e Durood', category: 'Fiqh', htmlUrl: '/books/ghusl.html', pdfUrl: '/books/ghusl.pdf', coverUrl: '/books/ghusl.jpg' },
  { id: 'janaza', title: 'نمازِ جَنازہ کا طریقہ', author: 'Markaz e Durood', category: 'Fiqh', htmlUrl: '/books/janaza.html', pdfUrl: '/books/janaza.pdf', coverUrl: '/books/janaza.jpg' },
  { id: 'risala', title: 'رسالہ روحی شریف', author: 'Sultan Bahu', category: 'Tasawwuf', htmlUrl: '/books/risala.html', pdfUrl: '/books/risala.pdf', coverUrl: '/books/risala.jpg' },
  { id: 'shajra', title: 'شَجَرۂ شریف', author: 'Markaz e Durood', category: 'Shajra', htmlUrl: '/books/shajra.html', pdfUrl: '/books/shajra.pdf', coverUrl: '/books/shajra.jpg' },
  { id: 'wudu-namaz', title: 'وضو اور نماز کا طریقہ', author: 'Markaz e Durood', category: 'Fiqh', htmlUrl: '/books/wudu-namaz.html', pdfUrl: '/books/wudu-namaz.pdf', coverUrl: '/books/wudu-namaz.jpg' },
]

let done = false

// Adds the books that ship with the site to the database, one time only,
// so the admin can edit or delete them like any other book.
export async function ensureBooks() {
  if (done) return
  const db = getDb()
  const flag = db.collection('meta').doc('siteBooks')
  await db.runTransaction(async (tx) => {
    const seeded = await tx.get(flag)
    if (seeded.data()?.v === 3) return
    if (seeded.exists) {
      // Site already set up: only fill in PDFs and covers the admin left empty.
      const docs = await Promise.all(BOOKS.map((b) => tx.get(db.collection('bookResources').doc(b.id))))
      docs.forEach((doc, i) => {
        const old = doc.data()
        const b: { pdfUrl?: string; coverUrl?: string } = BOOKS[i]
        if (old) tx.update(doc.ref, { pdfUrl: old.pdfUrl || b.pdfUrl || '', coverUrl: old.coverUrl || b.coverUrl || '' })
      })
      tx.set(flag, { at: new Date(), v: 3 })
      return
    }
    const now = Date.now()
    BOOKS.forEach(({ id, ...book }, i) => {
      const at = new Date(now - i * 1000)
      tx.set(db.collection('bookResources').doc(id), { coverUrl: '', ...book, description: '', isFeatured: true, createdAt: at, updatedAt: at })
    })
    tx.set(flag, { at: new Date(), v: 3 })
  })
  done = true
}
