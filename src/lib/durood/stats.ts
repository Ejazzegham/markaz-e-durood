import { createHash } from 'crypto'
import { getDb } from '@/lib/db/firestore'
import { canonicalDuroodCategory, isBuiltInDuroodCategory } from '@/constants/duroodCategories'

// ---------------------------------------------------------------------------
// RUNNING TOTALS (this is what makes the counter update instantly)
//
// Before: every stats request re-read EVERY Durood submission and added them
// up, so the result had to be cached for minutes to protect Firestore's free
// daily read quota. That cache was the delay.
//
// Now: every submission also updates ONE small summary document
// (duroodAgg/summary) in the same moment it is saved. Reading the current
// numbers costs 1 read instead of thousands, so they can refresh every few
// seconds and a new Durood shows up straight away.
//
//  duroodAgg/summary            totals, per-day counts, categories, the latest
//                               sends and the top-10 leaderboards
//  duroodUserTotals/{period}__{hash}   one counter per named sender per period
//                               (all-time, today, this week, this month),
//                               only used to keep the top-10 lists correct
//
// Everything is rebuilt automatically from duroodSubmissions the first time
// it is needed (see getSummary) or on demand (rebuildAggregates).
// ---------------------------------------------------------------------------

const AGG_COLLECTION = 'duroodAgg'
const SUMMARY_DOC = 'summary'
const USER_TOTALS = 'duroodUserTotals'

const TOP_N = 10
const RECENT_N = 20
const KEEP_DAYS = 400
const MAX_CATEGORIES = 500

// "Today / this week / this month" follow the server clock (UTC on Vercel).
// To make the day roll over at midnight in your own time zone, set
// STATS_TZ_OFFSET_MINUTES in your environment (Pakistan = 300).
const TZ_MINUTES = Number(process.env.STATS_TZ_OFFSET_MINUTES) || 0

const shifted = (d: Date) => new Date(d.getTime() + TZ_MINUTES * 60000)
export const dayKey = (d: Date) => shifted(d).toISOString().slice(0, 10)
export const monthKey = (d: Date) => dayKey(d).slice(0, 7)
export const yearKey = (d: Date) => dayKey(d).slice(0, 4)
// Weeks start on Sunday, same as before.
export const weekStartKey = (d: Date) => {
  const s = shifted(d)
  return new Date(s.getTime() - s.getUTCDay() * 86400000).toISOString().slice(0, 10)
}

export interface Sender {
  name: string
  count: number
}
interface Board {
  key: string
  top: Sender[]
}
export interface RecentRow {
  name: string
  count: number
  type: string
  createdAt: string
  city: string
  country: string
}
export interface Summary {
  total: number
  totalSubmissions: number
  days: Record<string, number>
  years: Record<string, number>
  categories: { type: string; total: number; submissions: number }[]
  recent: RecentRow[]
  boards: { day: Board; week: Board; month: Board; all: Board }
  updatedAt: string
}

export interface SubmissionRow {
  userName: string
  duroodCount: number
  duroodType: string | null
  isAnonymous: boolean
  createdAt: Date
  city?: string
  country?: string
}

function emptySummary(now: Date): Summary {
  return {
    total: 0,
    totalSubmissions: 0,
    days: {},
    years: {},
    categories: [],
    recent: [],
    boards: {
      day: { key: dayKey(now), top: [] },
      week: { key: weekStartKey(now), top: [] },
      month: { key: monthKey(now), top: [] },
      all: { key: 'all', top: [] },
    },
    updatedAt: now.toISOString(),
  }
}

// Adds one submission to the totals part of the summary (not the boards).
function addToTotals(s: Summary, r: SubmissionRow, now: Date) {
  s.total += r.duroodCount
  s.totalSubmissions += 1

  const d = dayKey(r.createdAt)
  s.days[d] = (s.days[d] || 0) + r.duroodCount
  const y = d.slice(0, 4)
  s.years[y] = (s.years[y] || 0) + r.duroodCount

  const type = canonicalDuroodCategory(r.duroodType || 'General')
  let cat = s.categories.find((c) => c.type === type)
  if (!cat) {
    // Anyone can type a custom category; cap how many we track so the
    // summary document can never grow without limit.
    const key = s.categories.length >= MAX_CATEGORIES ? 'Other' : type
    cat = s.categories.find((c) => c.type === key)
    if (!cat) {
      cat = { type: key, total: 0, submissions: 0 }
      s.categories.push(cat)
    }
  }
  cat.total += r.duroodCount
  cat.submissions += 1

  s.recent.push({
    name: r.isAnonymous || !r.userName ? 'Anonymous' : String(r.userName),
    count: r.duroodCount,
    type,
    createdAt: r.createdAt.toISOString(),
    city: r.city || '',
    country: r.country || '',
  })
  s.recent.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
  s.recent = s.recent.slice(0, RECENT_N)

  // forget day-by-day numbers older than ~13 months (yearly totals stay)
  const cutoff = dayKey(new Date(now.getTime() - KEEP_DAYS * 86400000))
  for (const k of Object.keys(s.days)) if (k < cutoff) delete s.days[k]
}

// Name shown on the leaderboards. Anonymous sends are included too,
// grouped by city, so the boards are not empty when nobody types a name.
function boardName(r: SubmissionRow): string {
  if (!r.isAnonymous && r.userName) return String(r.userName)
  return r.city ? `Anonymous · ${r.city}` : 'Anonymous'
}

// Per-category leaderboards (home page dropdown), one small document each:
// duroodAgg/cat__{hash}. Sends with no category count as Durood.
type Period = 'day' | 'week' | 'month'
const PERIODS: Period[] = ['day', 'week', 'month']
type CatBoards = Record<Period, Board>

function boardCategory(type: string | null): string {
  const t = canonicalDuroodCategory(type || 'Durood')
  return t === 'General' ? 'Durood' : t
}

const catDocId = (category: string) => `cat__${userHash(category)}`

export async function getCategoryLeaderboard(category: string, now: Date = new Date()) {
  const snap = await getDb().collection(AGG_COLLECTION).doc(catDocId(boardCategory(category))).get()
  const boards = snap.data() as CatBoards | undefined
  const cur = emptySummary(now).boards
  const top = (p: Period) => (boards?.[p]?.key === cur[p].key ? boards[p].top : [])
  return { today: top('day'), weekly: top('week'), monthly: top('month') }
}

function bump(top: Sender[], name: string, count: number): Sender[] {
  const next = top.map((t) => ({ ...t }))
  const hit = next.find((t) => t.name === name)
  if (hit) hit.count = count
  else next.push({ name, count })
  // stable sort: on a tie, whoever got there first stays ahead
  next.sort((a, b) => b.count - a.count)
  return next.slice(0, TOP_N)
}

const userHash = (name: string) => createHash('sha1').update(name).digest('hex').slice(0, 20)

function periodIds(at: Date) {
  return {
    all: 'all',
    day: `d${dayKey(at)}`,
    week: `w${weekStartKey(at)}`,
    month: `m${monthKey(at)}`,
  }
}

// ---------------------------------------------------------------------------
// Rebuild everything from the submissions (one full scan). Runs once
// automatically if the summary does not exist yet, and can be re-run any
// time to repair the numbers.
// ---------------------------------------------------------------------------
export async function rebuildAggregates(): Promise<Summary> {
  const db = getDb()
  const now = new Date()
  const snap = await db
    .collection('duroodSubmissions')
    .where('status', '==', 'APPROVED')
    .select('userName', 'duroodCount', 'duroodType', 'isAnonymous', 'createdAt', 'city', 'country')
    .get()

  const rows: SubmissionRow[] = []
  for (const doc of snap.docs) {
    const d = doc.data()
    if (!d.createdAt?.toDate) continue
    rows.push({
      userName: d.userName,
      duroodCount: Number(d.duroodCount) || 0,
      duroodType: d.duroodType || null,
      isAnonymous: !!d.isAnonymous,
      createdAt: d.createdAt.toDate(),
      city: d.city || '',
      country: d.country || '',
    })
  }
  rows.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  const s = emptySummary(now)
  const cur = periodIds(now)
  const perUser: Record<'all' | 'day' | 'week' | 'month', Map<string, number>> = {
    all: new Map(),
    day: new Map(),
    week: new Map(),
    month: new Map(),
  }
  const inPeriod = {
    day: (d: Date) => dayKey(d) === dayKey(now),
    week: (d: Date) => weekStartKey(d) === weekStartKey(now),
    month: (d: Date) => monthKey(d) === monthKey(now),
  }

  for (const r of rows) {
    addToTotals(s, r, now)
    const name = boardName(r)
    const add = (m: Map<string, number>) => m.set(name, (m.get(name) || 0) + r.duroodCount)
    add(perUser.all)
    if (inPeriod.day(r.createdAt)) add(perUser.day)
    if (inPeriod.week(r.createdAt)) add(perUser.week)
    if (inPeriod.month(r.createdAt)) add(perUser.month)
  }

  const topOf = (m: Map<string, number>): Sender[] =>
    Array.from(m.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, TOP_N)
  s.boards.all.top = topOf(perUser.all)
  s.boards.day.top = topOf(perUser.day)
  s.boards.week.top = topOf(perUser.week)
  s.boards.month.top = topOf(perUser.month)

  // write the per-sender counters, then the summary
  const writes: { id: string; name: string; count: number }[] = []
  ;(['all', 'day', 'week', 'month'] as const).forEach((p) => {
    perUser[p].forEach((count, name) => writes.push({ id: `${cur[p]}__${userHash(name)}`, name, count }))
  })
  for (let i = 0; i < writes.length; i += 400) {
    const batch = db.batch()
    for (const w of writes.slice(i, i + 400)) {
      batch.set(db.collection(USER_TOTALS).doc(w.id), { name: w.name, count: w.count })
    }
    await batch.commit()
  }
  const byCategory = new Map<string, SubmissionRow[]>()
  for (const r of rows) {
    const c = boardCategory(r.duroodType)
    const list = byCategory.get(c)
    if (list) list.push(r)
    else byCategory.set(c, [r])
  }
  for (const [category, list] of Array.from(byCategory)) {
    const boards = {} as CatBoards
    const counters: { id: string; name: string; count: number }[] = []
    for (const p of PERIODS) {
      const totals = new Map<string, number>()
      for (const r of list) {
        if (!inPeriod[p](r.createdAt)) continue
        const name = boardName(r)
        totals.set(name, (totals.get(name) || 0) + r.duroodCount)
      }
      totals.forEach((count, name) =>
        counters.push({ id: `${cur[p]}__${userHash(name)}__${userHash(category)}`, name, count })
      )
      boards[p] = { key: s.boards[p].key, top: topOf(totals) }
    }
    for (let i = 0; i < counters.length; i += 400) {
      const batch = db.batch()
      for (const w of counters.slice(i, i + 400)) {
        batch.set(db.collection(USER_TOTALS).doc(w.id), { name: w.name, count: w.count })
      }
      await batch.commit()
    }
    await db.collection(AGG_COLLECTION).doc(catDocId(category)).set(boards)
  }

  await db.collection(AGG_COLLECTION).doc(SUMMARY_DOC).set(s)
  return s
}

// 1 read. Falls back to a one-time rebuild if the summary is missing.
export async function getSummary(): Promise<Summary> {
  const snap = await getDb().collection(AGG_COLLECTION).doc(SUMMARY_DOC).get()
  if (!snap.exists) return rebuildAggregates()
  return snap.data() as Summary
}

// ---------------------------------------------------------------------------
// Called right after a submission is saved. Updates the summary and the
// sender's counters in ONE transaction so concurrent sends never lose counts.
// Returns the new summary.
// ---------------------------------------------------------------------------
export async function recordSubmission(r: SubmissionRow): Promise<Summary> {
  const db = getDb()
  const now = new Date()
  const summaryRef = db.collection(AGG_COLLECTION).doc(SUMMARY_DOC)
  const name = boardName(r)
  const ids = periodIds(r.createdAt)
  const hash = userHash(name)
  const userRefs = (['all', 'day', 'week', 'month'] as const).map((p) => ({
    p,
    ref: db.collection(USER_TOTALS).doc(`${ids[p]}__${hash}`),
  }))

  const category = boardCategory(r.duroodType)
  const catRef = db.collection(AGG_COLLECTION).doc(catDocId(category))
  const catUserRefs = PERIODS.map((p) =>
    db.collection(USER_TOTALS).doc(`${ids[p]}__${hash}__${userHash(category)}`)
  )

  const result = await db.runTransaction(async (tx) => {
    const snaps = await tx.getAll(summaryRef, ...userRefs.map((u) => u.ref), catRef, ...catUserRefs)
    const sumSnap = snaps[0]
    if (!sumSnap.exists) return null // first run — rebuild below (includes this submission)

    const s = sumSnap.data() as Summary
    const fresh = emptySummary(now)
    // a new day/week/month starts an empty leaderboard
    s.boards = s.boards || fresh.boards
    for (const p of ['day', 'week', 'month', 'all'] as const) {
      if (s.boards[p]?.key !== fresh.boards[p].key) s.boards[p] = fresh.boards[p]
    }

    addToTotals(s, r, now)

    userRefs.forEach((u, i) => {
      const prev = snaps[i + 1].exists ? Number(snaps[i + 1].data()?.count) || 0 : 0
      const count = prev + r.duroodCount
      tx.set(u.ref, { name, count })
      s.boards[u.p].top = bump(s.boards[u.p].top, name, count)
    })

    const catSnaps = snaps.slice(1 + userRefs.length)
    const boards = (catSnaps[0].data() || {}) as CatBoards
    PERIODS.forEach((p, i) => {
      if (boards[p]?.key !== fresh.boards[p].key) boards[p] = fresh.boards[p]
      const count = (Number(catSnaps[i + 1].data()?.count) || 0) + r.duroodCount
      tx.set(catUserRefs[i], { name, count })
      boards[p] = { key: boards[p].key, top: bump(boards[p].top, name, count) }
    })
    tx.set(catRef, boards)

    s.updatedAt = now.toISOString()
    tx.set(summaryRef, s)
    return s
  })

  return result ?? (await rebuildAggregates())
}

// ---------------------------------------------------------------------------
// Turns the summary into the exact response shape the site already uses.
// ---------------------------------------------------------------------------
export function buildStats(s: Summary, now: Date = new Date()) {
  const today = dayKey(now)
  const weekStart = weekStartKey(now)
  const month = monthKey(now)
  const year = yearKey(now)

  let todayCount = 0
  let week = 0
  let monthCount = 0
  for (const [k, v] of Object.entries(s.days || {})) {
    if (k === today) todayCount += v
    if (k >= weekStart && k <= today) week += v
    if (k.startsWith(month)) monthCount += v
  }

  const dailyTrend: { date: string; count: number }[] = []
  for (let i = 29; i >= 0; i--) {
    const k = dayKey(new Date(now.getTime() - i * 86400000))
    dailyTrend.push({ date: k, count: s.days?.[k] || 0 })
  }

  const categories = (s.categories || [])
    .map((c) => ({
      type: c.type,
      total: c.total,
      submissions: c.submissions,
      custom: !isBuiltInDuroodCategory(c.type) && c.type !== 'General',
    }))
    .sort((a, b) => b.total - a.total || a.type.localeCompare(b.type))

  const board = (key: 'day' | 'week' | 'month' | 'all', expected: string): Sender[] =>
    s.boards?.[key]?.key === expected ? s.boards[key].top : []

  return {
    total: s.total || 0,
    today: todayCount,
    week,
    month: monthCount,
    year: s.years?.[year] || 0,
    totalSubmissions: s.totalSubmissions || 0,
    dailyTrend,
    categoryBreakdown: categories.map((c) => ({ category: c.type, count: c.total })),
    categories,
    recentActivity: (s.recent || []).slice(0, 10).map((r) => ({
      name: r.name,
      count: r.count,
      type: r.type,
      createdAt: r.createdAt,
      city: r.city,
      country: r.country,
    })),
    leaderboard: {
      today: board('day', today),
      weekly: board('week', weekStart),
      monthly: board('month', month),
      allTime: board('all', 'all'),
    },
  }
}

// Kept so existing imports keep working: fresh numbers from the summary.
export async function computeStats() {
  return buildStats(await getSummary())
}
