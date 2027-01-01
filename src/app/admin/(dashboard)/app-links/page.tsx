'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { FaGooglePlay, FaApple, FaWindows, FaMicrosoft } from 'react-icons/fa'

type Links = { playStoreUrl: string; iosUrl: string; desktopUrl: string; msStoreUrl: string }

const FIELDS: {
  key: keyof Links
  label: string
  help: string
  placeholder: string
  Icon: React.ComponentType<{ className?: string }>
}[] = [
  {
    key: 'playStoreUrl',
    label: 'Google Play (Android app)',
    help: 'Link of the app on Google Play. Leave empty to show "Coming Soon".',
    placeholder: 'https://play.google.com/store/apps/details?id=...',
    Icon: FaGooglePlay,
  },
  {
    key: 'iosUrl',
    label: 'App Store (iOS app)',
    help: 'Link of the app on the Apple App Store. Leave empty to show "Coming Soon".',
    placeholder: 'https://apps.apple.com/app/id...',
    Icon: FaApple,
  },
  {
    key: 'desktopUrl',
    label: 'Desktop software (Windows)',
    help: 'Direct download link of the setup (.exe) file. Leave empty to show "Coming Soon".',
    placeholder: 'https://github.com/.../Markaz.e.Durood.Setup.exe',
    Icon: FaWindows,
  },
  {
    key: 'msStoreUrl',
    label: 'Microsoft Store app',
    help: 'Link of the app on the Microsoft Store. Leave empty to show "Coming Soon".',
    placeholder: 'https://apps.microsoft.com/detail/...',
    Icon: FaMicrosoft,
  },
]

import AppVersionField from './AppVersionField'

export default function AdminAppLinksPage() {
  const [links, setLinks] = useState<Links>({ playStoreUrl: '', iosUrl: '', desktopUrl: '', msStoreUrl: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/admin/app-links')
      .then((r) => r.json())
      .then((data) => {
        if (data.links) setLinks(data.links)
        else toast.error(data.error || 'Could not load the links.')
      })
      .catch(() => toast.error('Could not load the links.'))
      .finally(() => setLoading(false))
  }, [])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/admin/app-links', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(links),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Could not save.')
        return
      }
      setLinks(data.links)
      toast.success('Links saved. The home page is updated.')
    } catch {
      toast.error('Could not save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-white mb-1">App Links</h1>
      <p className="text-gray-400 text-sm mb-6">
        These links are used by the &quot;Get the App&quot; buttons on the home page. Changes appear on the
        website within about a minute.
      </p>

      {loading ? (
        <p className="text-gray-400 text-sm">Loading...</p>
      ) : (
        <form onSubmit={save} className="space-y-5">
          {FIELDS.map(({ key, label, help, placeholder, Icon }) => (
            <div key={key} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
              <label htmlFor={key} className="flex items-center gap-2 text-white font-semibold text-sm mb-1">
                <Icon className="text-gold-400" />
                {label}
              </label>
              <p className="text-gray-500 text-xs mb-3">{help}</p>
              <input
                id={key}
                type="url"
                inputMode="url"
                value={links[key]}
                onChange={(e) => setLinks({ ...links, [key]: e.target.value })}
                placeholder={placeholder}
                className="w-full rounded-lg bg-black/30 border border-white/10 focus:border-gold-500/60 focus:outline-none px-3 py-2.5 text-sm text-white placeholder-gray-600"
              />
            </div>
          ))}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center rounded-lg bg-gold-500 hover:bg-gold-400 text-black font-semibold text-sm px-6 py-2.5 transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Links'}
          </button>
        </form>
      )}
      <AppVersionField />
    </div>
  )
}
