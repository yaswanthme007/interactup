import type { Metadata, Viewport } from 'next'
import { Anek_Latin, Anek_Devanagari, Anek_Tamil, Anek_Bangla } from 'next/font/google'
import { Shell } from '@/components/Shell'
import './globals.css'

const latin = Anek_Latin({ subsets: ['latin'], axes: ['wdth'], variable: '--f-latin', display: 'swap' })
const deva = Anek_Devanagari({ subsets: ['devanagari'], variable: '--f-deva', preload: false, display: 'swap' })
const tamil = Anek_Tamil({ subsets: ['tamil'], variable: '--f-tamil', preload: false, display: 'swap' })
const bangla = Anek_Bangla({ subsets: ['bengali'], variable: '--f-bangla', preload: false, display: 'swap' })

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3100'
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'InteractUp: say it out loud', template: '%s | InteractUp' },
  description: 'A free community where 6,000+ students and young professionals across India practise speaking, compete, and build real projects together.',
  robots: { index: false, follow: false },
  icons: { icon: '/icon.svg' },
  openGraph: { type: 'website', siteName: 'InteractUp', locale: 'en_IN' },
  twitter: { card: 'summary_large_image' },
}
export const viewport: Viewport = { themeColor: '#cb220f', width: 'device-width', initialScale: 1 }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN" className={`${latin.variable} ${deva.variable} ${tamil.variable} ${bangla.variable}`} suppressHydrationWarning><body><Shell>{children}</Shell></body></html>
}
