'use client'
import PageHeading from '@/components/PageHeading'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  FaUser,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaCheckCircle,
  FaExclamationCircle,
  FaSignOutAlt,
  FaBell,
  FaCog,
  FaTachometerAlt,
  FaSpinner,
} from 'react-icons/fa'
import {
  MAX_PER_DAY,
  formatTime,
  loadSettings,
  saveSettings,
  slotTimes,
  REMINDER_EVENT,
  type ReminderSettings,
} from '@/lib/durood/reminder'

interface Profile {
  id: string
  name: string
  email: string
  role: string
  totalSubmissions: number
  createdAt: string | null
}

type Notice = { type: 'ok' | 'err'; text: string } | null

const card = 'bg-green-850/80 border border-gold-500/20 rounded-2xl p-5 sm:p-6'
const input =
  'w-full h-12 rounded-xl bg-white/10 border border-white/20 px-4 text-white placeholder-white/50 focus:outline-none focus:border-gold-500'
const label = 'block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5'
const primaryBtn =
  'inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-gold-500 hover:bg-gold-600 text-black font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed'

function NoticeBar({ notice }: { notice: Notice }) {
  if (!notice) return null
  const ok = notice.type === 'ok'
  return (
    <div
      role={ok ? 'status' : 'alert'}
      className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm mb-4 border ${
        ok
          ? 'bg-green-500/10 border-green-400/30 text-green-300'
          : 'bg-red-500/10 border-red-400/30 text-red-300'
      }`}
    >
      {ok ? <FaCheckCircle className="mt-0.5 shrink-0" /> : <FaExclamationCircle className="mt-0.5 shrink-0" />}
      <span>{notice.text}</span>
    </div>
  )
}

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2.5 text-white font-semibold text-lg mb-4">
      <span className="w-8 h-8 rounded-lg bg-gold-500/10 border border-gold-500/20 text-gold-500 text-sm flex items-center justify-center">
        {icon}
      </span>
      {children}
    </h2>
  )
}

export default function ProfilePage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  // details form
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [detailsBusy, setDetailsBusy] = useState(false)
  const [detailsNotice, setDetailsNotice] = useState<Notice>(null)

  // password form
  const [curPw, setCurPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [pwBusy, setPwBusy] = useState(false)
  const [pwNotice, setPwNotice] = useState<Notice>(null)

  // reminder prefs (stored on this device, same as the home-page card)
  const [reminder, setReminder] = useState<ReminderSettings | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/profile', { cache: 'no-store' })
      if (res.status === 401) {
        router.replace('/account/login?from=/account/profile')
        return
      }
      const data = await res.json()
      if (res.ok && data.user) {
        setProfile(data.user)
        setName(data.user.name)
        setEmail(data.user.email)
      } else {
        setDetailsNotice({ type: 'err', text: data.error || 'Could not load your profile.' })
      }
    } catch {
      setDetailsNotice({ type: 'err', text: 'Could not load your profile. Check your connection.' })
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    load()
    setReminder(loadSettings())
    const sync = () => setReminder(loadSettings())
    window.addEventListener(REMINDER_EVENT, sync)
    return () => window.removeEventListener(REMINDER_EVENT, sync)
  }, [load])

  const emailChanged = !!profile && email.trim().toLowerCase() !== profile.email
  const detailsDirty = !!profile && (name.trim() !== profile.name || emailChanged)

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault()
    setDetailsNotice(null)
    setDetailsBusy(true)
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          ...(emailChanged ? { currentPassword: emailPassword } : {}),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setDetailsNotice({ type: 'err', text: data.error || 'Could not save your changes.' })
        return
      }
      setProfile((p) => (p ? { ...p, name: data.user.name, email: data.user.email } : p))
      setName(data.user.name)
      setEmail(data.user.email)
      setEmailPassword('')
      setDetailsNotice({ type: 'ok', text: 'Your profile has been updated.' })
      router.refresh()
      // let the navbar pick up the new name
      window.dispatchEvent(new Event('med-user-updated'))
    } catch {
      setDetailsNotice({ type: 'err', text: 'Could not save your changes. Please try again.' })
    } finally {
      setDetailsBusy(false)
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault()
    setPwNotice(null)
    if (newPw.length < 6) {
      setPwNotice({ type: 'err', text: 'New password must be at least 6 characters.' })
      return
    }
    if (newPw !== confirmPw) {
      setPwNotice({ type: 'err', text: 'New passwords do not match.' })
      return
    }
    setPwBusy(true)
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: curPw, newPassword: newPw, confirmPassword: confirmPw }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setPwNotice({ type: 'err', text: data.error || 'Could not change your password.' })
        return
      }
      setCurPw('')
      setNewPw('')
      setConfirmPw('')
      setPwNotice({ type: 'ok', text: 'Password changed successfully.' })
    } catch {
      setPwNotice({ type: 'err', text: 'Could not change your password. Please try again.' })
    } finally {
      setPwBusy(false)
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    router.push('/')
    router.refresh()
  }

  const updateReminder = (patch: Partial<ReminderSettings>) => {
    if (!reminder) return
    const next = { ...reminder, ...patch }
    saveSettings(next)
    setReminder(next)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-950 via-green-850 to-green-950">
        <FaSpinner className="animate-spin text-gold-500 text-2xl" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-950 via-green-850 to-green-950 px-4">
        <div className={`${card} max-w-md w-full text-center`}>
          <NoticeBar notice={detailsNotice} />
          <Link href="/account/login?from=/account/profile" className={primaryBtn}>
            Sign in
          </Link>
        </div>
      </div>
    )
  }

  const joined = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : null

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-950 via-green-850 to-green-950 pt-28 pb-16 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
<div className="w-full "><PageHeading title="My Profile" urTitle="میرا پروفائل" urSubtitle="اپنی معلومات دیکھیں اور تبدیل کریں" /></div>
        {/* Header */}
        <div className={`${card} flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left`}>
          <span className="w-20 h-20 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 text-green-950 flex items-center justify-center text-3xl font-bold shrink-0">
            {profile.name.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-white truncate">{profile.name}</h1>
            <p className="text-gray-400 text-sm truncate">{profile.email}</p>
            <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-2 text-xs">
              {profile.role !== 'USER' && (
                <span className="px-3 py-1 rounded bg-gold-500/15 border border-gold-500/30 text-gold-400 font-semibold">
                  {profile.role.replace('_', ' ')}
                </span>
              )}
              <span className="px-3 py-1 rounded bg-white/5 border border-white/10 text-gray-300">
                {profile.totalSubmissions.toLocaleString()} Durood submissions
              </span>
              {joined && (
                <span className="px-3 py-1 rounded bg-white/5 border border-white/10 text-gray-300">
                  Member since {joined}
                </span>
              )}
            </div>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-gold-500/30 text-gold-400 hover:bg-gold-500/10 text-sm font-semibold transition shrink-0"
          >
            <FaTachometerAlt /> Dashboard
          </Link>
        </div>

        {/* Profile details */}
        <form onSubmit={saveDetails} className={card}>
          <SectionTitle icon={<FaUser />}>Profile details</SectionTitle>
          <NoticeBar notice={detailsNotice} />
          <div className="space-y-4">
            <div>
              <label htmlFor="pf-name" className={label}>Full name</label>
              <input id="pf-name" className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
            </div>
            <div>
              <label htmlFor="pf-email" className={label}>Email address</label>
              <div className="relative">
                <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gold-500 text-sm" />
                <input id="pf-email" type="email" className={`${input} pl-11`} value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
            </div>
            {emailChanged && (
              <div>
                <label htmlFor="pf-email-pw" className={label}>Current password (required to change email)</label>
                <input
                  id="pf-email-pw"
                  type="password"
                  autoComplete="current-password"
                  className={input}
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  required
                />
              </div>
            )}
          </div>
          <div className="mt-5">
            <button type="submit" className={primaryBtn} disabled={detailsBusy || !detailsDirty}>
              {detailsBusy ? <FaSpinner className="animate-spin" /> : null}
              Save changes
            </button>
          </div>
        </form>

        {/* Password */}
        <form onSubmit={savePassword} className={card}>
          <SectionTitle icon={<FaLock />}>Change password</SectionTitle>
          <NoticeBar notice={pwNotice} />
          <div className="space-y-4">
            <div>
              <label htmlFor="pw-cur" className={label}>Current password</label>
              <input id="pw-cur" type={showPw ? 'text' : 'password'} autoComplete="current-password" className={input} value={curPw} onChange={(e) => setCurPw(e.target.value)} required />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pw-new" className={label}>New password</label>
                <input id="pw-new" type={showPw ? 'text' : 'password'} autoComplete="new-password" minLength={6} className={input} value={newPw} onChange={(e) => setNewPw(e.target.value)} required />
              </div>
              <div>
                <label htmlFor="pw-confirm" className={label}>Confirm new password</label>
                <input id="pw-confirm" type={showPw ? 'text' : 'password'} autoComplete="new-password" minLength={6} className={input} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required />
              </div>
            </div>
            <button type="button" onClick={() => setShowPw((v) => !v)} className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-gold-400 transition">
              {showPw ? <FaEyeSlash /> : <FaEye />} {showPw ? 'Hide' : 'Show'} passwords
            </button>
          </div>
          <div className="mt-5">
            <button type="submit" className={primaryBtn} disabled={pwBusy}>
              {pwBusy ? <FaSpinner className="animate-spin" /> : null}
              Update password
            </button>
          </div>
        </form>

        {/* Durood reminder */}
        {reminder && (
          <div className={card}>
            <SectionTitle icon={<FaBell />}>Durood reminder</SectionTitle>
            <p className="text-gray-400 text-sm mb-4">
              Saved on this device. The reminder card on the home page and the pop-up use these settings.
            </p>
            <label className="flex items-center justify-between gap-4 rounded-xl bg-white/5 border border-white/10 px-4 py-3 cursor-pointer">
              <span className="text-white text-sm">
                Remind me
                <span className="block text-gold-400 text-sm" lang="ur">مجھے یاد دلائیں</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-label="Remind me"
                checked={reminder.enabled}
                onChange={(e) => updateReminder({ enabled: e.target.checked })}
                className="w-5 h-5 accent-gold-500"
              />
            </label>
            <div className={`mt-4 ${reminder.enabled ? '' : 'opacity-40 pointer-events-none'}`}>
              <p className={label}>Times per day</p>
              <div className="flex gap-2">
                {Array.from({ length: MAX_PER_DAY }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => updateReminder({ perDay: n })}
                    className={`flex-1 h-10 rounded-xl border font-semibold transition ${
                      reminder.perDay === n
                        ? 'bg-gold-500 border-gold-500 text-black'
                        : 'bg-white/5 border-gold-500/30 text-white hover:bg-white/10'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {slotTimes(reminder.perDay).map((t, i) => (
                  <span key={i} className="px-3 py-1 rounded-lg bg-gold-500/15 border border-gold-500/30 text-gold-400 text-xs font-semibold">
                    {formatTime(t)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Sign out */}
        <div className={`${card} flex items-center justify-between gap-4`}>
          <SectionTitle icon={<FaCog />}>Session</SectionTitle>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-red-400/40 text-red-300 hover:bg-red-500/10 font-semibold text-sm transition -mt-4"
          >
            <FaSignOutAlt /> Sign out
          </button>
        </div>
      </div>
    </div>
  )
}
