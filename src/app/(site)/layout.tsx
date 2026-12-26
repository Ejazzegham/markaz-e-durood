import type { Metadata, Viewport } from 'next'
import { Inter, Playfair_Display, Outfit } from 'next/font/google'
import '../globals.css'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import SplashScreen from '@/components/SplashScreen'
import VisitorTracker from '@/components/VisitorTracker'
import OfflinePack from '@/components/OfflinePack'
import DuroodSync from '@/components/DuroodSync'
import DuroodReminderPopup from '@/components/DuroodReminder'
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister'

const outfit = Outfit({ subsets: ['latin'], display: 'swap', variable: '--font-heading' })
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})
const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  display: 'swap',
  variable: '--font-playfair',
})

const siteUrl = 'https://markaz-e-durood.vercel.app'
const siteName = 'Markaz e Durood'
const description =
  'Markaz e Durood is a global platform dedicated to learning, reciting and spreading the blessings of Durood Shareef upon Prophet Muhammad ﷺ — featuring live durood counting, naat, books, audio, bayan and online classes.'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Markaz e Durood — Spreading the Blessings of Durood Shareef',
    template: '%s | Markaz e Durood',
  },
  description,
  keywords: [
    'Durood Shareef',
    'Salawat',
    'Naat Shareef',
    'Islamic resources',
    'online Quran classes',
    'Markaz e Durood',
  ],
  applicationName: siteName,
  manifest: '/manifest.json',
  authors: [{ name: siteName }],
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/logo.png', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/icons/apple-touch-icon.png',
  },
  openGraph: {
    type: 'website',
    url: siteUrl,
    siteName,
    title: 'Markaz e Durood — Spreading the Blessings of Durood Shareef',
    description,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: siteName }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Markaz e Durood — Spreading the Blessings of Durood Shareef',
    description,
    images: ['/og-image.png'],
  },
}

export const viewport: Viewport = {
  themeColor: '#0a1a10',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${outfit.variable} ${playfair.variable} font-sans`}>
        <VisitorTracker />
        <DuroodSync />
        <DuroodReminderPopup />
        <ServiceWorkerRegister />
        <SplashScreen>
          <Navbar />
          <div className="pt-16 min-h-screen flex flex-col">
            <main className="flex-grow">
              {children}
            </main>
            <OfflinePack />
            <Footer />
          </div>
        </SplashScreen>
      </body>
    </html>
  )
}