import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'NSE Alpha Assistant',
  description: 'Real-time NSE market data, predictive signals, and risk analytics',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
