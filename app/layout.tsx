import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'MarketMate | Content desk',
  description: 'Plan a publishing week and export a brief for your team, without connecting social accounts.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
