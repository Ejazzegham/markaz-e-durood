import Link from 'next/link'
import { FaArrowLeft } from 'react-icons/fa'

/** The one heading used on every page except home: running English and Urdu title in a gold light frame. */
export default function PageHeading({ title, urTitle, subtitle, urSubtitle, icon, backHref = '/', children }: {
  title: string
  urTitle?: string
  subtitle?: React.ReactNode
  urSubtitle?: string
  icon?: React.ReactNode
  backHref?: string
  children?: React.ReactNode
}) {
  const half = Array.from({ length: 4 }, (_, i) => (
    <span key={i} className="ph-set">
      <span className="ph-word">{title}</span><b>◆</b>
      {urTitle && <><span className="ph-word ph-ur" lang="ur" dir="rtl">{urTitle}</span><b>◆</b></>}
    </span>
  ))
  return (
    <header className="ph mb-8 w-full rounded-xl px-3 py-4">
      <div className="flex items-center gap-3">
        <Link href={backHref} aria-label="Back" className="shrink-0 rounded border border-gold-500/40 p-3 text-gold-500 transition-colors hover:bg-gold-500 hover:text-green-950">
          <FaArrowLeft />
        </Link>
        {icon && <div aria-hidden className="ph-icon hidden shrink-0 rounded border border-gold-500 bg-gold-500/10 p-3 text-gold-500 sm:block">{icon}</div>}
        <h1 className="hero-title ph-title min-w-0 flex-1">
          <span className="sr-only">{title}{urTitle ? ` ${urTitle}` : ''}</span>
          <span className="ph-track" aria-hidden dir="ltr">{half}{half.map((el) => <span key={`b${el.key}`} className="ph-set">{el.props.children}</span>)}</span>
        </h1>
      </div>
      {subtitle && <p className="mt-1 text-center text-base text-gray-300 sm:text-[17px]">{subtitle}</p>}
      {urSubtitle && <p className="ph-ursub text-center" lang="ur" dir="rtl">{urSubtitle}</p>}
      {children && <div className="mt-3 flex flex-wrap items-center justify-center gap-3">{children}</div>}
    </header>
  )
}
