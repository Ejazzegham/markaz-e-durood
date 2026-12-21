import type { Metadata } from 'next'
import TajweedReader from '@/components/quran/TajweedReader'

export const metadata: Metadata = {
  title: 'Tajwid Quran e Pak',
  description: '16 line colour coded Tajweed Quran Pak. Read online or save it for offline reading.',
}

export default function TajweedPage() {
  const base = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '')
  return <TajweedReader base={`${base}/tajweed-16`} />
}
