'use client'

import { useEffect, useRef, useState } from 'react'
import { FaFacebook, FaThumbsUp, FaComment, FaExternalLinkAlt } from 'react-icons/fa'

// ============================================================
// FACEBOOK PAGE SECTION — full-width, real posts via Graph API
// ============================================================
// Pulls actual posts from the Page using the Facebook Graph API and
// renders them as fully custom cards — the only way to get a
// genuinely wide Facebook feed, since Facebook's free "Page Plugin"
// widget is hard-capped at 500px by Facebook itself (a documented
// platform limit, not something adjustable from here).
//
// Needs FACEBOOK_PAGE_ID + FACEBOOK_PAGE_ACCESS_TOKEN set in the
// environment (see .env.example for how to get a token that doesn't
// expire). Until that's configured — or if the request ever fails —
// this automatically falls back to Facebook's official centered
// widget instead of showing a broken section.
//
// Page: https://www.facebook.com/sultanfiazulhassan
// ============================================================

const FACEBOOK_PAGE_URL = 'https://www.facebook.com/sultanfiazulhassan'
const FB_HEIGHT = 800 // used only by the fallback widget

interface FacebookPost {
  id: string
  message: string
  permalinkUrl: string
  createdTime: string
  image: string | null
  likeCount: number
  commentCount: number
}

function timeAgo(iso?: string) {
  if (!iso) return ''
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  const units: [number, string][] = [
    [31536000, 'year'],
    [2592000, 'month'],
    [604800, 'week'],
    [86400, 'day'],
    [3600, 'hour'],
    [60, 'minute'],
  ]
  for (const [secs, label] of units) {
    const val = Math.floor(seconds / secs)
    if (val >= 1) return `${val} ${label}${val > 1 ? 's' : ''} ago`
  }
  return 'just now'
}

function formatCount(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

declare global {
  interface Window {
    FB?: { XFBML: { parse: (el?: HTMLElement) => void } }
  }
}

interface FacebookComment {
  id: string
  author: string
  message: string
  createdTime: string
}

function Comments({ postId, count }: { postId: string; count: number }) {
  const [open, setOpen] = useState(false)
  const [comments, setComments] = useState<FacebookComment[]>([])
  const [next, setNext] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')

  async function load(after?: string) {
    setStatus('loading')
    try {
      const params = new URLSearchParams({ postId })
      if (after) params.set('after', after)
      const res = await fetch(`/api/facebook/comments?${params}`)
      if (!res.ok) throw new Error('failed')
      const data = await res.json()
      setComments((old) => (after ? [...old, ...data.comments] : data.comments))
      setNext(data.next)
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  function toggle() {
    setOpen(!open)
    if (!open && (status === 'idle' || status === 'error')) load()
  }

  if (!count) return null

  return (
    <div className="px-4 pb-4">
      <button type="button" onClick={toggle} aria-expanded={open} className="text-xs text-gold-500 hover:underline">
        {open ? 'Hide comments' : 'View comments'}
      </button>

      {open && (
        <div className="mt-3 max-h-72 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden space-y-2">
          {comments.map((c) => (
            <div key={c.id} dir="auto" className="rounded-xl bg-white/[0.05] px-3 py-2">
              <p className="text-white text-xs font-semibold">{c.author}</p>
              <p className="text-gray-300 text-sm break-words">{c.message}</p>
              <p className="text-gray-500 text-[10px]">{timeAgo(c.createdTime)}</p>
            </div>
          ))}
          {status === 'loading' && <p className="text-gray-500 text-xs">Loading...</p>}
          {status === 'done' && !comments.length && <p className="text-gray-500 text-xs">No text comments to show.</p>}
          {status === 'error' && (
            <button type="button" onClick={() => load(next ?? undefined)} className="text-red-400 text-xs">
              Could not load comments. Try again
            </button>
          )}
          {status === 'done' && next && (
            <button type="button" onClick={() => load(next)} className="text-xs text-blue-400 hover:underline">
              Load more comments
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function FallbackWidget() {
  const pageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!document.getElementById('fb-root')) {
      const root = document.createElement('div')
      root.id = 'fb-root'
      document.body.prepend(root)
    }
    if (window.FB) {
      window.FB.XFBML.parse(pageRef.current ?? undefined)
      return
    }
    if (document.getElementById('facebook-jssdk')) return
    const script = document.createElement('script')
    script.id = 'facebook-jssdk'
    script.src = 'https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v19.0'
    script.async = true
    script.defer = true
    script.crossOrigin = 'anonymous'
    document.body.appendChild(script)
  }, [])

  // Facebook's widget itself can never exceed 500px (a hard limit Meta
  // enforces server-side), so rather than leaving a small box floating
  // in a lot of empty space, the section is designed as a deliberate
  // wide split: a branded panel filling the extra width on one side,
  // the live widget on the other.
  return (
    <div className="relative w-full rounded-3xl border border-gold-500/20 bg-gradient-to-b from-white/[0.05] to-black/40 backdrop-blur-xl p-5 sm:p-8 lg:p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] overflow-hidden">
      <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />
      <div className="absolute top-[-20%] left-[-10%] w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative grid lg:grid-cols-[1fr_auto] gap-10 lg:gap-14 items-center">
        {/* ---------------- Branded panel (left) ---------------- */}
        <div className="text-center lg:text-left">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto lg:mx-0 mb-6">
            <FaFacebook className="text-blue-500 text-3xl" />
          </div>
          <h3 className="text-white text-2xl sm:text-3xl font-bold mb-4">
            Join our community on Facebook
          </h3>
          <p className="text-gray-400 text-sm sm:text-base max-w-xl mx-auto lg:mx-0 leading-relaxed">
            Our Facebook page is where the Markaz e Durood community gathers
            between visits to the site — daily reminders to recite Durood
            Shareef, announcements for upcoming mehfils and gatherings,
            photographs and short clips from our programs, and, from time to
            time, live broadcasts of sermons and Durood ceremonies as they
            happen. It&apos;s often the fastest way to hear about a program before
            it begins, and the simplest way to stay close to the reminders
            and teachings shared by Sultan Fiaz ul Hassan Qadri each week.
            Many thousands from our community already follow along there —
            we&apos;d love for you to join them.
          </p>
          <a
            href={FACEBOOK_PAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-7 bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-lg font-semibold transition-all text-sm"
          >
            <FaFacebook /> Follow Our Page
          </a>
        </div>

        {/* ---------------- Live widget (right) ---------------- */}
        <div className="w-full lg:w-[500px] flex justify-center overflow-hidden rounded-2xl" style={{ minHeight: FB_HEIGHT }}>
          <div
            ref={pageRef}
            className="fb-page w-full"
            data-href={FACEBOOK_PAGE_URL}
            data-tabs="timeline"
            data-width=""
            data-height={FB_HEIGHT}
            data-small-header="false"
            data-adapt-container-width="true"
            data-hide-cover="false"
            data-show-facepile="true"
          >
            <blockquote cite={FACEBOOK_PAGE_URL} className="fb-xfbml-parse-ignore">
              <a href={FACEBOOK_PAGE_URL} target="_blank" rel="noopener noreferrer">
                Sultan Fiaz ul Hassan Qadri
              </a>
            </blockquote>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------- Day view: 5 layouts ----------------

const LAYOUTS = ['Magazine', 'Timeline', 'Gallery', 'Spotlight', 'Mosaic'] as const
type Layout = (typeof LAYOUTS)[number]

// The layout visitors see first. Set SHOW_LAYOUT_SWITCHER to false to lock it.
const DEFAULT_LAYOUT: Layout = 'Spotlight'
const SHOW_LAYOUT_SWITCHER: boolean = false

const CARD = 'rounded-2xl overflow-hidden border border-white/10 bg-white/[0.03] hover:border-gold-500/40 transition-colors'

// Day and time follow the visitor's own clock.
const dayKey = (iso: string) => new Date(iso).toDateString()
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

function dayLabel(key: string) {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (key === new Date().toDateString()) return 'Today'
  if (key === yesterday.toDateString()) return 'Yesterday'
  return 'Day before yesterday'
}

function Stats({ post }: { post: FacebookPost }) {
  return (
    <div className="flex items-center gap-3 text-[11px] text-gray-400">
      <span className="mr-auto">{clock(post.createdTime)}</span>
      <span className="flex items-center gap-1"><FaThumbsUp className="text-blue-500" /> {formatCount(post.likeCount)}</span>
      <span className="flex items-center gap-1"><FaComment className="text-gold-500" /> {formatCount(post.commentCount)}</span>
    </div>
  )
}

// One post. `frame` sets the picture's shape; `side` puts the picture beside the text.
function PostCard({ post, frame = 'aspect-video', side = false, big = false }: { post: FacebookPost; frame?: string; side?: boolean; big?: boolean }) {
  return (
    <article className={CARD}>
      <a href={post.permalinkUrl} target="_blank" rel="noopener noreferrer" className={side ? 'flex flex-col md:flex-row' : 'block'}>
        {post.image && (
          <div className={`bg-black overflow-hidden ${side ? 'md:w-2/5 shrink-0' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.image} alt="" loading="lazy" className={`w-full ${frame}`} />
          </div>
        )}
        <div className="flex-1 min-w-0 p-4 space-y-3">
          {post.message && (
            <p dir="auto" className={`leading-relaxed break-words ${big ? 'text-white text-lg line-clamp-6' : 'text-gray-300 text-sm line-clamp-4'}`}>
              {post.message}
            </p>
          )}
          <Stats post={post} />
        </div>
      </a>
      <Comments postId={post.id} count={post.commentCount} />
    </article>
  )
}

// 1. Newest post large, the rest of the day in a grid.
function Magazine({ posts }: { posts: FacebookPost[] }) {
  const [lead, ...rest] = posts
  return (
    <div className="space-y-6">
      <PostCard post={lead} side big frame="h-full max-h-[480px] object-contain" />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
        {rest.map((p) => <PostCard key={p.id} post={p} frame="aspect-video object-cover" />)}
      </div>
    </div>
  )
}

// 2. The day in time order, one post under another.
function Timeline({ posts }: { posts: FacebookPost[] }) {
  return (
    <ol className="max-w-3xl mx-auto border-l border-gold-500/30 ml-2 sm:ml-auto space-y-8">
      {[...posts].reverse().map((p) => (
        <li key={p.id} className="relative pl-6">
          <span className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-gold-500" />
          <p className="text-gold-500 text-sm font-semibold mb-2">{clock(p.createdTime)}</p>
          <PostCard post={p} side frame="h-full object-contain" />
        </li>
      ))}
    </ol>
  )
}

// 3. Full pictures with nothing cropped, packed in columns.
function Gallery({ posts }: { posts: FacebookPost[] }) {
  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 gap-6">
      {posts.map((p) => (
        <div key={p.id} className="mb-6 break-inside-avoid">
          <PostCard post={p} frame="h-auto" />
        </div>
      ))}
    </div>
  )
}

// 4. One large post, with the day's list beside it.
function Spotlight({ posts }: { posts: FacebookPost[] }) {
  const [id, setId] = useState(posts[0].id)
  const active = posts.find((p) => p.id === id) ?? posts[0]
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
      <PostCard key={active.id} post={active} big frame="max-h-[560px] object-contain" />
      <div className="max-h-[720px] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden space-y-2">
        {posts.map((p) => (
          <button key={p.id} type="button" onClick={() => setId(p.id)} aria-pressed={p.id === active.id}
            className={`w-full flex gap-3 p-2 rounded-xl border text-left ${p.id === active.id ? 'border-gold-500 bg-gold-500/10' : 'border-white/10 hover:bg-white/[0.05]'}`}>
            {p.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image} alt="" className="w-20 h-16 rounded-lg object-cover shrink-0" />
            )}
            <span className="flex-1 min-w-0">
              <span dir="auto" className="block text-gray-200 text-xs line-clamp-2">{p.message || 'Photo post'}</span>
              <span className="block mt-1 text-gray-500 text-[11px]">{clock(p.createdTime)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

// 5. Picture tiles with the text laid over them.
function Mosaic({ posts }: { posts: FacebookPost[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 auto-rows-[190px] sm:auto-rows-[240px] grid-flow-dense gap-3">
      {posts.map((p, i) => (
        <a key={p.id} href={p.permalinkUrl} target="_blank" rel="noopener noreferrer"
          className={`group relative block ${CARD} ${i % 7 === 0 ? 'col-span-2 row-span-2' : ''}`}>
          {p.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          )}
          <div className="absolute inset-x-0 bottom-0 p-3 pt-12 bg-gradient-to-t from-black via-black/75 to-transparent space-y-2">
            <p dir="auto" className="text-white text-xs sm:text-sm line-clamp-2">{p.message}</p>
            <Stats post={p} />
          </div>
        </a>
      ))}
    </div>
  )
}

const VIEWS = { Magazine, Timeline, Gallery, Spotlight, Mosaic }

function DayFeed({ posts }: { posts: FacebookPost[] }) {
  const [layout, setLayout] = useState<Layout>(DEFAULT_LAYOUT)
  const [picked, setPicked] = useState<string | null>(null)
  const days = [0, 1, 2].map((back) => {
    const d = new Date()
    d.setDate(d.getDate() - back)
    return d.toDateString()
  })
  // Open on the newest of the three days that has posts.
  const day = picked ?? days.find((d) => posts.some((p) => dayKey(p.createdTime) === d)) ?? days[0]
  const dayPosts = posts.filter((p) => dayKey(p.createdTime) === day)
  const View = VIEWS[layout]
  const tab = (on: boolean) => `shrink-0 px-4 py-2 rounded-lg text-sm border transition-colors ${on ? 'bg-gold-500 border-gold-500 text-black font-semibold' : 'border-white/15 text-gray-300 hover:border-gold-500/50'}`
  const row = 'flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

  return (
    <div className="space-y-6">
      <div className={row}>
        {days.map((d) => (
          <button key={d} type="button" onClick={() => setPicked(d)} aria-pressed={d === day} className={tab(d === day)}>
            {dayLabel(d)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-gray-400 text-sm">{dayPosts.length} {dayPosts.length === 1 ? 'post' : 'posts'}</p>
        {SHOW_LAYOUT_SWITCHER && (
          <div className={`${row} max-w-full`}>
            {LAYOUTS.map((l) => (
              <button key={l} type="button" onClick={() => setLayout(l)} aria-pressed={l === layout} className={tab(l === layout)}>
                {l}
              </button>
            ))}
          </div>
        )}
      </div>
      {dayPosts.length ? (
        <View key={day} posts={dayPosts} />
      ) : (
        <p className="py-16 text-center text-gray-400 text-sm">No posts on this day.</p>
      )}
    </div>
  )
}

export default function FacebookSection() {
  const [posts, setPosts] = useState<FacebookPost[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/facebook/posts')
      .then((res) => res.json())
      .then((data) => {
        if (data.error || !data.posts?.length) {
          setPosts(null)
        } else {
          setPosts(data.posts)
        }
      })
      .catch(() => setPosts(null))
      .finally(() => setLoading(false))
  }, [])

  return (
    <section
      className="relative py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-10 overflow-hidden"
      style={{ background: 'linear-gradient(to bottom, #071018, #02070d)' }}
    >
      {/* Decorative glows to match the site's premium look */}
      <div className="absolute top-[-15%] left-[-10%] w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[500px] h-[500px] bg-gold-500/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="text-center mb-10 sm:mb-14">
          <div className="flex justify-center mb-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20">
              <FaFacebook className="text-blue-500 text-xs" />
              <span className="text-blue-400 text-xs font-medium tracking-wider">FOLLOW US</span>
            </div>
          </div>

          <h2 className="text-gold-500 text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Our Facebook Page
          </h2>
          <div className="flex justify-center mb-5">
            <div className="w-20 h-[2px] bg-gold-500"></div>
          </div>
          <p className="text-gray-400 text-sm sm:text-base max-w-xl mx-auto">
            Stay connected with our latest pictures, videos and updates from Facebook.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-gold-500/10 bg-white/[0.03] animate-pulse h-80" />
            ))}
          </div>
        ) : posts ? (
          <>
            {/* Real posts, pulled live via the Graph API — full width */}
            <div className="rounded-2xl p-[3px] bg-[linear-gradient(135deg,#f6d365,#f0568c,#8b5cf6,#38bdf8,#34d399,#f6d365)] shadow-[-14px_0_50px_-18px_#f0568c,14px_0_50px_-18px_#38bdf8]">
              <div className="rounded-[13px] bg-[#050c13] p-4 sm:p-8">
                <DayFeed posts={posts} />
              </div>
            </div>
          </>
        ) : null}

        {!loading && !posts && (
          // Not configured yet, or the request failed — graceful fallback
          // to Facebook's own official widget instead of a broken section.
          <FallbackWidget />
        )}

        {posts && (
          <div className="flex justify-center">
            <a
              href={FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-8 sm:mt-10 bg-gold-500 hover:bg-gold-600 text-black px-8 py-3.5 rounded-lg font-semibold transition-all"
            >
              Visit Our Facebook Page
              <FaExternalLinkAlt className="text-xs" />
            </a>
          </div>
        )}
      </div>
    </section>
  )
}
