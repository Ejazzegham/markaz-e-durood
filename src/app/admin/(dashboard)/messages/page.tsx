'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'

type Message = { id: string; name: string; email: string; subject: string; message: string; createdAt: string | null }

export default function AdminMessagesPage() {
  const [items, setItems] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/messages')
      .then((r) => r.json())
      .then((data) => {
        if (data.items) setItems(data.items)
        else toast.error(data.error || 'Could not load the messages.')
      })
      .catch(() => toast.error('Could not load the messages.'))
      .finally(() => setLoading(false))
  }, [])

  const remove = async (id: string) => {
    if (!window.confirm('Delete this message?')) return
    const res = await fetch(`/api/admin/messages?id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => null)
    if (res?.ok) setItems((list) => list.filter((m) => m.id !== id))
    else toast.error('Could not delete the message.')
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-white mb-6">Contact Messages</h1>
      {loading && <p className="text-gray-400 text-sm">Loading...</p>}
      {!loading && items.length === 0 && <p className="text-gray-400 text-sm">No messages yet.</p>}
      <div className="space-y-4">
        {items.map((m) => (
          <div key={m.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
            <p className="text-white font-semibold break-words">{m.subject}</p>
            <p className="text-gray-400 text-xs mt-1 break-words">
              {m.name} · <a className="text-gold-400 hover:underline" href={`mailto:${m.email}`}>{m.email}</a>
              {m.createdAt ? ` · ${new Date(m.createdAt).toLocaleString()}` : ''}
            </p>
            <p className="text-gray-300 text-sm mt-3 whitespace-pre-wrap break-words">{m.message}</p>
            <button type="button" onClick={() => remove(m.id)} className="mt-3 text-xs text-red-300 hover:text-red-200">Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}
