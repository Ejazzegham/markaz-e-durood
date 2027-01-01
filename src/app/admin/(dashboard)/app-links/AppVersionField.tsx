'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'

export default function AppVersionField() {
  const [latest, setLatest] = useState('')

  useEffect(() => {
    fetch('/api/app/version', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setLatest(d.latest || ''))
      .catch(() => {})
  }, [])

  const save = async () => {
    const res = await fetch('/api/admin/app-version', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latest: latest.trim() }),
    }).catch(() => null)
    if (res?.ok) toast.success('Saved')
    else toast.error((await res?.json().catch(() => null))?.error || 'Could not save.')
  }

  return (
    <div className="mt-8 max-w-xl rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-white font-semibold">Latest app version on Play Store</p>
      <p className="text-gray-400 text-xs mt-1">Set this only after the new release is live. Older apps then show the update screen.</p>
      <div className="mt-3 flex gap-2">
        <input value={latest} onChange={(e) => setLatest(e.target.value)} placeholder="1.5.0" aria-label="Latest app version" className="input-field flex-1" />
        <button type="button" onClick={save} className="btn-primary text-sm px-4">Save</button>
      </div>
    </div>
  )
}
