# Markaz e Durood website

Next.js 14 site with an admin panel. Data is stored in Firebase Firestore and uploads in Cloudflare R2.

## Run it

1. Copy `.env.example` to `.env` and fill in your keys.
2. `npm install`
3. `npm run db:seed` creates the admin login.
4. `npm run dev`, then open http://localhost:3000 (admin is at /admin).

## Books

The books in `public/books` are added to the database the first time the Books page is opened. After that, manage them in Admin > Books: add, edit or delete. Each book has a Read button, and a Download PDF button if a PDF is attached. If you leave the cover empty, one is made from the title. Changes can take about 3 minutes to show.

Files uploaded through admin are stored in R2 and may not be saved for offline use.

Uploading HTML or PDF files needs R2 to allow uploads from your website address (CORS).

## Durood Sharif

The pages in `public/duroods` are managed in Admin > Durood Sharif, the same way as books.

## Book files on R2

The files in `public/books` and `public/duroods` are not stored in GitHub. After adding or changing one, run `node scripts/upload-books-r2.js`. `R2_PUBLIC_URL` must be set where the site is built. Keep a backup of these two folders.

## Offline use

The "Save for offline use" button at the bottom of each page downloads the Quran text and translation, duroods, books and daily hadith. Quran audio is not included. Durood sent without internet is queued and sent later.

## Home page

The home page shows an Ayah of the day, taken from the Quran files in `public/quran-data`.

## Fonts

Arabic uses Bombay Black (`font-arabic`, `lang="ar"`). Urdu uses Jameel Noori Nastaleeq (`font-urdu`, `lang="ur"`). Font files are in `public/fonts`.

## Urdu Tafseer Jalalain

There is no free online source, so add one file per surah as `public/quran-data/jalalain-ur/1.json` to `114.json`. Each is a list of ayah texts, or an object keyed by ayah number.

## Firestore limits

The free plan allows about 50,000 reads a day, so the server caches results. The Blaze plan with a budget alert is safer for a busy site.

Optional settings: `CONTENT_CACHE_SECONDS` (180), `STATS_CACHE_SECONDS` (5), `VISITORS_CACHE_SECONDS` (900), `STATS_TZ_OFFSET_MINUTES` (set 300 for Pakistan time).

If Durood totals look wrong, log in to admin and run this in the browser console:

    fetch('/api/admin/durood/rebuild', { method: 'POST' })
