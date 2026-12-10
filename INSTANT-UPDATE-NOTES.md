# Instant Durood updates

Why it was slow: the counter re-read EVERY submission to add them up, so the
result had to be cached for 5 minutes (to stay inside Firestore's free
50,000 reads/day), and the pages only re-checked every 1-3 minutes.

What changed
- Every Durood sent now also updates ONE small summary document
  (duroodAgg/summary): total, today/week/month/year, categories, latest sends
  and top-10 leaderboards. Reading it costs 1 read, so it can refresh every
  few seconds.
- The sender sees their numbers update the moment they press Send (the server
  returns the new numbers in the reply).
- Everyone else's pages refresh every 8-10 s (only while the tab is open) and
  immediately when they come back to the tab.
- Submit is also faster: the city/country lookup now runs alongside the
  rate-limit check instead of after it.
- The submit reply no longer includes the sender's IP address.

Files
  src/lib/durood/stats.ts                (rewritten - running totals)
  src/lib/cache/ttlCache.ts              (+primeCache, +liveCacheHeaders)
  src/app/api/durood/submit/route.ts
  src/app/api/durood/stats/route.ts
  src/app/api/durood/categories/route.ts
  src/app/api/durood/recent/route.ts
  src/app/api/admin/durood/rebuild/route.ts   (new, admin-only repair button)
  src/app/(site)/page.tsx
  src/app/(site)/durood-count/page.tsx
  src/components/home/TopSendersLeaderboard.tsx

Deploying
1. Copy these files over your project (same paths) and deploy. No new
   packages, no new Firestore index.
2. The first visit after deploy builds the totals automatically from your
   existing submissions (one full read, one time only). Nothing to run.
3. If numbers ever look wrong (e.g. you deleted submissions by hand in the
   Firebase console): log in to /admin, open the browser console and run
     fetch('/api/admin/durood/rebuild',{method:'POST'}).then(r=>r.json()).then(console.log)

Optional environment variables
- STATS_CACHE_SECONDS (default 5)  how long the server/CDN may reuse numbers.
- STATS_TZ_OFFSET_MINUTES (default 0 = UTC)  set 300 so "today" resets at
  midnight Pakistan time instead of 5 am.

Still recommended: upgrade Firebase to Blaze (pay-as-you-go) with a budget
alert. Free daily reads are still the limit for very busy days.
