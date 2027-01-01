'use client'

import { Suspense, useEffect, useState } from 'react'
import Image from 'next/image'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { FaCheckCircle, FaEye, FaEyeSlash, FaGoogle } from 'react-icons/fa'

type Mode = 'login' | 'register' | 'forgot'

const PATHS: Record<Mode, string> = {
  login: '/account/login',
  register: '/account/register',
  forgot: '/account/forgot-password',
}

const Ur = ({ children, className = '' }: { children: string; className?: string }) => (
  <span className={`au-ur ${className}`} lang="ur" dir="rtl">{children}</span>
)

function Field({ en, ur, type = 'text', value, onChange, autoComplete }: {
  en: string
  ur: string
  type?: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
}) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  const id = `au-${en.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <div className={`au-f ${isPassword ? 'au-pw' : ''}`}>
      <input
        id={id}
        type={isPassword && show ? 'text' : type}
        placeholder=" "
        required
        minLength={autoComplete === 'new-password' ? 6 : undefined}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <label htmlFor={id}>{en}</label>
      <Ur>{ur}</Ur>
      <i />
      {isPassword && (
        <button type="button" className="au-eye" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? <FaEye /> : <FaEyeSlash />}
        </button>
      )}
    </div>
  )
}

function Screen({ initial }: { initial: Mode }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  // only ever go to a page on this website after signing in
  const from = searchParams.get('from') || '/'
  const redirectTo = /^\/(?![\/\\])[\w\-./?=&%]*$/.test(from) ? from : '/'
  const googleError = searchParams.get('error')
  const [mode, setMode] = useState<Mode>(initial)
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [rememberMe, setRememberMe] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(
    googleError === 'google-password'
      ? 'Please sign in with your email and password for this account.'
      : googleError === 'google'
        ? 'Google sign-in did not work. Please try again.'
        : ''
  )
  const [success, setSuccess] = useState(false)

  const set = (key: keyof typeof form) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  const show = (next: Mode) => {
    setMode(next)
    setError('')
    setSuccess(false)
  }

  // Keep the screen in step with the address (navbar links, back button)
  useEffect(() => {
    const match = (Object.keys(PATHS) as Mode[]).find((key) => PATHS[key] === pathname)
    if (match) show(match)
  }, [pathname])

  const go = (next: Mode) => {
    show(next)
    window.history.replaceState(null, '', PATHS[next] + window.location.search)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (mode === 'register') {
      if (form.password !== form.confirmPassword) return setError('Passwords do not match.')
      if (form.password.length < 6) return setError('Password must be at least 6 characters.')
    }

    const endpoint = { login: '/api/auth/login', register: '/api/auth/register', forgot: '/api/auth/forgot-password' }[mode]
    const body = {
      login: { email: form.email, password: form.password, remember: rememberMe },
      register: form,
      forgot: { email: form.email },
    }[mode]

    setSubmitting(true)
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) return setError(data.error || 'Something went wrong. Please try again.')

      setSuccess(true)
      if (mode !== 'forgot') {
        setTimeout(() => {
          router.push(mode === 'register' ? '/' : redirectTo)
          router.refresh()
        }, 1000)
      }
    } catch {
      setError('Could not connect. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const heading = {
    login: ['Sign In', 'لاگ اِن'],
    register: ['Create Account', 'نیا اکاؤنٹ'],
    forgot: ['Reset Password', 'نیا پاس ورڈ'],
  }[mode]
  const action = {
    login: ['Sign In', 'داخل ہوں'],
    register: ['Create Account', 'اکاؤنٹ بنائیں'],
    forgot: ['Send Reset Link', 'لنک بھیجیں'],
  }[mode]

  return (
    <div className="au bg-green-875">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className={`au-box ${mode === 'register' ? 'au-up' : ''}`}>
        <div className="au-pane au-brand">
          <div className="au-halo">
            {Array.from({ length: 33 }, (_, i) => (
              <b key={i} style={{ '--a': `${((i * 360) / 33).toFixed(1)}deg`, animationDelay: `${(i * 0.18).toFixed(2)}s` } as React.CSSProperties} />
            ))}
            <Image src="/logo.png" alt="Markaz e Durood logo" width={150} height={150} priority />
          </div>
          <h2 className="hero-title au-title">Markaz e Durood</h2>
          <p>Spreading Blessings of Durood Shareef</p>
          <hr />
          <Ur className="au-name">مرکزِ درود</Ur>
          <Ur className="au-motto">درود شریف کی برکات کا فروغ</Ur>
        </div>

        <div className="au-pane au-side">
          {success ? (
            <div className="au-done" role="status">
              <FaCheckCircle />
              <h1 className="hero-title">
                {mode === 'forgot' ? 'Check Your Email' : mode === 'register' ? 'Account Created!' : 'Welcome Back!'}
              </h1>
              <p>
                {mode === 'forgot'
                  ? `If an account exists for ${form.email}, we’ve sent a link to reset your password. It’s valid for 1 hour.`
                  : 'Taking you to the website…'}
              </p>
              {mode === 'forgot' && (
                <button type="button" className="au-link" onClick={() => go('login')}>Back to Sign In <Ur>واپس</Ur></button>
              )}
            </div>
          ) : (
            <form key={mode} onSubmit={handleSubmit}>
              <h1 className="hero-title au-head">{heading[0]} <Ur>{heading[1]}</Ur></h1>
              {mode === 'register' && <Field en="Full Name" ur="پورا نام" autoComplete="name" value={form.name} onChange={set('name')} />}
              <Field en="Email Address" ur="ای میل" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
              {mode !== 'forgot' && (
                <Field en="Password" ur="پاس ورڈ" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} />
              )}
              {mode === 'register' && (
                <Field en="Confirm Password" ur="پاس ورڈ کی تصدیق" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} />
              )}
              {mode === 'login' && (
                <div className="au-row">
                  <label>
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                    Remember Me <Ur>مجھے یاد رکھیں</Ur>
                  </label>
                  <button type="button" onClick={() => go('forgot')}>Forgot Password? <Ur>پاس ورڈ بھول گئے؟</Ur></button>
                </div>
              )}
              {error && <p className="au-error" role="alert">{error}</p>}
              <button type="submit" className="au-go" disabled={submitting}>
                {submitting ? 'Please wait…' : <>{action[0]} <Ur>{action[1]}</Ur></>}
              </button>
              {mode !== 'forgot' && (
                <>
                  <div className="au-or">or <Ur>یا</Ur></div>
                  <a className="au-google" href={`/api/auth/google?from=${encodeURIComponent(redirectTo)}`}>
                    <FaGoogle aria-hidden /> Continue with Google
                  </a>
                </>
              )}
              <button type="button" className="au-link" onClick={() => go(mode === 'login' ? 'register' : 'login')}>
                {mode === 'login' && <>New here? Sign Up <Ur>نیا اکاؤنٹ بنائیں</Ur></>}
                {mode === 'register' && <>Sign In <Ur>پہلے سے اکاؤنٹ ہے؟</Ur></>}
                {mode === 'forgot' && <>Back to Sign In <Ur>واپس</Ur></>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AuthScreen({ initial }: { initial: Mode }) {
  return (
    <Suspense fallback={<div className="min-h-[calc(100vh-80px)]" />}>
      <Screen initial={initial} />
    </Suspense>
  )
}

const CSS = `
.au { min-height: calc(100vh - 80px); display: flex; align-items: center; justify-content: center; padding: 28px 16px; color: #fff; }
.au-box { position: relative; width: 100%; max-width: 940px; height: 660px; overflow: hidden; border-radius: 14px; border: 1px solid #d4af3755; background: #08261a; }
.au-pane { position: absolute; top: 0; bottom: 0; width: 50%; display: flex; flex-direction: column; align-items: center; padding: 28px; transition: transform .7s cubic-bezier(.65,0,.25,1); }
.au-brand { left: 0; z-index: 2; justify-content: center; text-align: center; }
.au-side { left: 50%; overflow-y: auto; }
.au-side > * { margin: auto 0; }
.au-up .au-brand { transform: translateX(100%); }
.au-up .au-side { transform: translateX(-100%); }
.au-brand::before { content: ''; position: absolute; inset: 34px 48px; z-index: -1; border: 1px solid #d4af37; border-radius: 220px 220px 10px 10px; background: #d4af370d; animation: au-glow 3.5s ease-in-out infinite; }
.au .au-ur { font-family: 'Sarem Urdu', 'Jameel Noori Nastaleeq', serif; font-weight: 400; line-height: 2; }
.au-halo { position: relative; margin: 12px 0; border-radius: 50%; animation: au-float 4s ease-in-out infinite; }
.au-halo b { position: absolute; left: 50%; top: 50%; width: 8px; height: 8px; margin: -4px; border-radius: 50%; background: #8a6f1f; transform: rotate(var(--a)) translateY(-94px); animation: au-bead 5.94s infinite; }
.au-title { margin: 8px 0 4px; font-size: 30px; color: #fff; animation: au-rise 1s both; }
.au-brand p { color: #e9c967; }
.au-brand hr { width: 90px; border: 0; border-top: 1px solid #d4af37; margin: 14px 0 6px; }
.au .au-name { font-size: 30px; line-height: 1.25; }
.au .au-motto { font-size: 21px; line-height: 1.5; color: #ffe9a0; }
.au form { width: 100%; max-width: 320px; display: grid; gap: 12px; }
.au form > * { animation: au-rise .6s both; }
.au form > :nth-child(n+3) { animation-delay: .12s; }
.au form > :nth-child(n+5) { animation-delay: .24s; }
.au-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 26px; }
.au-head .au-ur { font-size: 22px; color: #e9c967; }
.au-f { position: relative; }
.au-f input { width: 100%; padding: 22px 0 8px; font-size: 16px; color: #fff; background: transparent; border: 0; border-bottom: 1px solid #d4af3788; border-radius: 0; outline: 0; }
.au-f input:-webkit-autofill { -webkit-text-fill-color: #fff; transition: background-color 9999s; }
.au-pw input { padding-right: 40px; }
.au-f > label, .au-f > .au-ur { position: absolute; top: 14px; pointer-events: none; transition: .3s; }
.au-f > label { left: 0; color: #b8cdbf; }
.au-f > .au-ur { right: 0; top: 8px; color: #e9c967; }
.au-pw > .au-ur { right: 36px; }
.au-f:focus-within > label, .au-f input:not(:placeholder-shown) ~ label { top: -2px; font-size: 11px; color: #ffe9a0; }
.au-f:focus-within > .au-ur, .au-f input:not(:placeholder-shown) ~ .au-ur { top: -10px; right: 0; font-size: 14px; color: #ffe9a0; }
.au-f i { position: absolute; bottom: 0; left: 50%; width: 0; height: 2px; background: #ffe9a0; transition: .45s; }
.au-f:focus-within i { left: 0; width: 100%; }
.au-eye { position: absolute; right: 0; bottom: 6px; padding: 4px; color: #e9c967; }
.au-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px; font-size: 13px; }
.au-row label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.au-row input { width: 16px; height: 16px; accent-color: #d4af37; }
.au-row button { color: #ffe9a0; }
.au-row .au-ur, .au-go .au-ur, .au-link .au-ur { font-size: 17px; }
.au-error { padding: 8px 12px; font-size: 14px; text-align: center; color: #fecaca; border: 1px solid #ef444466; border-radius: 6px; background: #ef44441a; }
.au-go { position: relative; overflow: hidden; padding: 10px; border-radius: 8px; background: #d4af37; color: #08261a; font-weight: 600; transition: transform .2s, box-shadow .3s; }
.au-go:hover { transform: translateY(-2px); box-shadow: 0 8px 24px #d4af3766; }
.au-go:disabled { opacity: .6; cursor: not-allowed; }
.au-go::after { content: ''; position: absolute; top: 0; bottom: 0; left: -60%; width: 40%; transform: skewX(-20deg); background: linear-gradient(90deg, transparent, #fff9, transparent); animation: au-shine 3s infinite; }
.au-or { display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 13px; color: #b8cdbf; }
.au-or::before, .au-or::after { content: ''; flex: 1; border-top: 1px solid #d4af3755; }
.au-google { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 10px; border-radius: 8px; background: #1a73e8; color: #fff; font-weight: 500; transition: transform .2s, background .2s; }
.au-google:hover { transform: translateY(-2px); background: #1765cc; }
.au-link { padding: 4px; text-decoration: underline; }
.au-done { max-width: 320px; text-align: center; display: grid; gap: 12px; justify-items: center; }
.au-done > svg { font-size: 56px; color: #d4af37; }
.au-done h1 { font-size: 26px; }
@keyframes au-glow { 0%, 100% { box-shadow: 0 0 0 7px #08261a, 0 0 0 8px #d4af3766; } 50% { box-shadow: 0 0 0 7px #08261a, 0 0 0 8px #ffe9a0, 0 0 45px 6px #d4af3766; } }
@keyframes au-float { 50% { translate: 0 -9px; } }
@keyframes au-bead { 0%, 8% { background: #fff3b8; box-shadow: 0 0 10px 3px #ffd978; } 20%, 100% { background: #8a6f1f; box-shadow: none; } }
@keyframes au-rise { from { opacity: 0; translate: 0 18px; } }
@keyframes au-shine { 60%, 100% { left: 130%; } }
@media (max-width: 700px) {
  .au { padding: 12px 8px; align-items: flex-start; }
  .au-box { height: auto; }
  .au-pane { position: relative; top: auto; bottom: auto; left: auto; width: 100%; padding: 22px 18px; }
  .au-up .au-brand, .au-up .au-side { transform: none; }
  .au-brand::before { inset: 10px 30px; }
  .au-halo { margin: 16px 0; }
  .au-halo img { width: 96px; height: 96px; }
  .au-halo b { width: 6px; height: 6px; margin: -3px; transform: rotate(var(--a)) translateY(-62px); }
  .au-title { font-size: 24px; }
  .au .au-name { font-size: 24px; }
  .au .au-motto { font-size: 18px; }
  .au-head { font-size: 22px; }
}
@media (prefers-reduced-motion: reduce) { .au *, .au *::before, .au *::after { animation: none !important; transition: none !important; } }
`
