'use client'
import PageHeading from '@/components/PageHeading'

import type { ReactNode } from 'react'

interface QuranTitleBarProps {
  backHref: string
  icon: ReactNode
  titleWhite: string
  titleGold: string
  subtitle?: ReactNode
  /** Right-aligned stat badges / action buttons */
  actions?: ReactNode
}

// Shared premium header used across every /quran page — mirrors the title
// bar used on the Resources pages (gold-accented glass panel, icon badge,
// two-tone heading) so the Quran Pak section matches the rest of the site.
export default function QuranTitleBar({ backHref, icon, titleWhite, titleGold, subtitle, actions }: QuranTitleBarProps) {
  const urTitle = titleGold === 'Bookmarks' ? 'محفوظ آیات' : titleWhite === 'Tajwid' ? 'تجویدی قرآنِ پاک' : 'قرآنِ پاک'
  return (
    <PageHeading title={`${titleWhite} ${titleGold}`.trim()} urTitle={urTitle} urSubtitle="قرآنِ پاک کی تلاوت اور مطالعہ" subtitle={subtitle} icon={icon} backHref={backHref}>
      {actions}
    </PageHeading>
  )
}
