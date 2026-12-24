'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  FaDonate,
  FaArrowLeft,
  FaCheckCircle,
  FaLock,
  FaCopy,
  FaCheck,
} from 'react-icons/fa'

type BankId = 'pk' | 'uk'

interface BankAccount {
  id: BankId
  flag: string
  countryLabel: string
  currency: string
  currencySymbol: string
  quickAmounts: number[]
  fields: { label: string; value: string }[]
}

// Exact values as provided by the trust — numbers/codes are kept
// byte-for-byte as given; only the bank display name's casing is tidied
// up for readability. Kept in sync with BANK_ACCOUNTS in the mobile app's
// DonateScreen.tsx so both platforms show identical account details.
const BANK_ACCOUNTS: BankAccount[] = [
  {
    id: 'pk',
    flag: '🇵🇰',
    countryLabel: 'Pakistan',
    currency: 'PKR',
    currencySymbol: 'Rs',
    quickAmounts: [500, 1000, 2500, 5000, 10000],
    fields: [
      { label: 'Account Name', value: 'Hazrat Sultan Bahu Trust' },
      { label: 'Bank Name', value: 'United Bank' },
      { label: 'Branch', value: 'Abdulla Pur, Faisalabad' },
      { label: 'Branch Code', value: '1353' },
      { label: 'Account No.', value: '211024233' },
    ],
  },
  {
    id: 'uk',
    flag: '🌍',
    countryLabel: 'International',
    currency: 'GBP',
    currencySymbol: '£',
    quickAmounts: [10, 25, 50, 100, 250],
    fields: [
      { label: 'Account Title', value: 'HSBT Current' },
      { label: 'Account Name', value: 'Hazrat Sultan Bahu Trust' },
      { label: 'Bank', value: 'NatWest' },
      { label: 'Sort Code', value: '010085' },
      { label: 'Account No.', value: '14053837' },
      { label: 'Charity No.', value: '292697' },
      { label: 'IBAN', value: 'GB07NWBK01008514053837' },
    ],
  },
]

export default function DonatePage() {
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const [selectedBank, setSelectedBank] = useState<BankId | null>('pk')
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    amount: '',
    message: '',
    anonymous: false,
  })

  const activeBank = BANK_ACCOUNTS.find((b) => b.id === selectedBank) ?? null

  // This page is open to everyone — no account required. If the visitor
  // happens to be signed in, prefill their account name/email so they don't
  // have to retype it (they can still tick "donate anonymously").
  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setFormData((prev) => ({
            ...prev,
            name: prev.name || data.user.name || '',
            email: prev.email || data.user.email || '',
          }))
        }
      })
      .catch(() => {})
  }, [])

  const handleSelectBank = (id: BankId) => {
    setSelectedBank(id)
    setFormData((prev) => ({ ...prev, amount: '' }))
    setError('')
  }

  const handleCopy = async (fieldKey: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(fieldKey)
      setTimeout(() => setCopiedField((prev) => (prev === fieldKey ? null : prev)), 2000)
    } catch {
      // Clipboard access can fail (e.g. insecure context) — the value is
      // still visible and selectable on the page either way.
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!activeBank) {
      setError('Please choose which account you sent your donation to.')
      return
    }

    const amount = parseFloat(formData.amount)
    if (!amount || amount <= 0) {
      setError('Please enter a valid donation amount.')
      return
    }

    setSubmitting(true)
    try {
      // Which bank account the transfer went to has no matching field on
      // the server record, so — same as the mobile app — that detail is
      // folded into the message text instead of an unrecognized top-level
      // key.
      const bankNote = `Sent via bank transfer to the ${activeBank.countryLabel} account (${activeBank.currency} ${activeBank.currencySymbol}${amount}).`
      const fullMessage = [bankNote, formData.message.trim()].filter(Boolean).join('\n\n')

      const res = await fetch('/api/donations/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donorName: formData.anonymous ? undefined : formData.name || undefined,
          email: formData.email || undefined,
          amount,
          currency: activeBank.currency,
          message: fullMessage,
          isAnonymous: formData.anonymous,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Could not submit. Please try again.')
        return
      }
      setFormData({ name: formData.name, email: formData.email, amount: '', message: '', anonymous: false })
      setSubmitted(true)
      setTimeout(() => setSubmitted(false), 4000)
    } catch {
      setError('Could not submit. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const box = 'dn-box rounded-xl border border-gold-500/30 bg-white/5 p-4'
  const input = 'w-full rounded border border-gold-500/40 bg-black/20 px-3 py-3 text-sm text-white placeholder-white/50 focus:border-gold-500 focus:outline-none disabled:opacity-50'

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#041a11] px-3 py-8">
      <style>{CSS}</style>
      <div className="dn mx-auto max-w-5xl rounded-xl p-4 text-white sm:p-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-gold-500 hover:text-white">
          <FaArrowLeft /> Back
        </Link>
        <div className="mb-4 text-center">
          <h1 className="dn-title">Support Markaz e Durood</h1>
          <p className="text-sm text-white/80">Help us spread Durood and Salam worldwide. No account needed.</p>
        </div>

        <div className="grid items-start gap-3 md:grid-cols-2">
          {BANK_ACCOUNTS.map((b, i) => (
            <div key={b.id} className={`${box} dn-bank`} style={{ animationDelay: `${i * 0.2}s` }}>
              <h3 className="mb-2 text-gold-500">{b.flag} {b.countryLabel} · {b.currency}</h3>
              {b.fields.map((f) => {
                const fieldKey = `${b.id}-${f.label}`
                const isCopied = copiedField === fieldKey
                return (
                  <div key={f.label} className="flex items-center gap-2 border-b border-gold-500/20 py-1.5 text-sm">
                    <span className="w-28 shrink-0 text-white/60">{f.label}</span>
                    <b className="min-w-0 flex-1 break-words">{f.value}</b>
                    <button type="button" onClick={() => handleCopy(fieldKey, f.value)} aria-label={`Copy ${f.label}`}
                      className="shrink-0 rounded-sm border border-gold-500/40 p-2 text-gold-500 transition-colors hover:bg-gold-500 hover:text-green-950">
                      {isCopied ? <FaCheck size={11} /> : <FaCopy size={11} />}
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        <div className={`${box} mt-3`} style={{ animationDelay: '0.4s' }}>
          {submitted ? (
            <div className="py-8 text-center">
              <FaCheckCircle className="mx-auto mb-3 text-5xl text-gold-500" />
              <h2>Thank You!</h2>
              <p className="text-white/80">Your donation has been recorded. Our team will confirm receipt of your transfer shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <h3 className="text-gold-500">Already sent? Let us know</h3>
              <div className="grid grid-cols-2 gap-2">
                {BANK_ACCOUNTS.map((b) => (
                  <button key={b.id} type="button" onClick={() => handleSelectBank(b.id)} aria-pressed={b.id === selectedBank}
                    className={`rounded border border-gold-500/40 py-2.5 text-sm font-bold ${b.id === selectedBank ? 'bg-gold-500 text-green-950' : 'hover:border-gold-500'}`}>
                    {b.countryLabel} · {b.currency}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {activeBank?.quickAmounts.map((a) => (
                  <button key={a} type="button" onClick={() => setFormData({ ...formData, amount: String(a) })}
                    className={`rounded border border-gold-500/40 px-4 py-2 text-xs font-bold transition-colors ${formData.amount === String(a) ? 'bg-gold-500 text-green-950' : 'hover:bg-gold-500/20'}`}>
                    {activeBank.currencySymbol} {a.toLocaleString()}
                  </button>
                ))}
              </div>
              <input type="number" min="1" step="1" required className={input} placeholder={`Donation Amount (${activeBank?.currency})`}
                value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} />
              <div className="grid gap-3 sm:grid-cols-2">
                <input type="text" className={input} placeholder="Full Name" disabled={formData.anonymous} required={!formData.anonymous}
                  value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                <input type="email" className={input} placeholder="Email Address (optional)"
                  value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
              </div>
              <textarea rows={2} className={`${input} resize-none`} placeholder="Message (Optional)"
                value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={formData.anonymous} onChange={(e) => setFormData({ ...formData, anonymous: e.target.checked })} />
                <FaLock className="text-gold-500" /> Donate anonymously
              </label>
              {error && <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
              <button type="submit" disabled={submitting} className="dn-go flex w-full items-center justify-center gap-2 rounded py-3 font-black uppercase text-green-950 disabled:opacity-60">
                <FaDonate /> {submitting ? 'Submitting...' : "I've Sent This Donation"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

const CSS = `
.dn { position: relative; background: linear-gradient(135deg, #06281c, #0f4a32, #0a3323, #06281c); background-size: 300% 300%; animation: dn-flow 10s ease infinite alternate; }
.dn::before { content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 2px; pointer-events: none; background: linear-gradient(90deg, #d4af37, #fff3bd, #34d399, #d4af37) 0 0 / 200% 100%; -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: dn-run 5s linear infinite alternate; }
.dn-title { background: linear-gradient(100deg, #d4af37 40%, #fff3bd 50%, #d4af37 60%) 100% 0 / 300% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: dn-shine 5s ease-in-out infinite; }
.dn-box { position: relative; overflow: hidden; animation: dn-up .8s backwards; transition: translate .3s, border-color .3s; }
.dn-bank:hover { translate: 0 -4px; border-color: #d4af37; }
.dn-bank::after { content: ''; position: absolute; top: 0; bottom: 0; left: -60%; width: 35%; transform: skewX(-20deg); pointer-events: none; background: linear-gradient(90deg, transparent, rgba(255,255,255,.12), transparent); animation: dn-sweep 6s infinite; }
.dn-go { background: linear-gradient(90deg, #d4af37, #fff3bd, #d4af37) 0 0 / 200% 100%; animation: dn-run 3s linear infinite alternate; }
@keyframes dn-flow { to { background-position: 100% 100%; } }
@keyframes dn-run { to { background-position: 100% 0; } }
@keyframes dn-shine { 60%, 100% { background-position: 0 0; } }
@keyframes dn-up { from { opacity: 0; transform: translateY(24px); } }
@keyframes dn-sweep { 45%, 100% { left: 140%; } }
@media (prefers-reduced-motion: reduce) { .dn, .dn::before, .dn-title, .dn-box, .dn-bank::after, .dn-go { animation: none; } }
`
