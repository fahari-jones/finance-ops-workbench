import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google'
import { connection } from 'next/server'
import { BooksProvider } from '@/components/books-context'
import { StorageNotice } from '@/components/storage-notice'
import { WorkbenchNav } from '@/components/workbench-nav'
import { todayIsoDate } from '@/lib/receivables'
import './globals.css'

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-sans',
})
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
})

export const metadata: Metadata = {
  title: "Why Profit Isn't Cash — Finance Operations Workbench",
  description:
    'Daily bookkeeping and monthly profit-to-cash analysis for small businesses. Transactions update receivables, payables, financial statements, cash-flow analysis, and history from the same records.',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#ffffff',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Render per request so "today" (and every derived due date) is always current.
  await connection()
  const todayIso = todayIsoDate()

  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} bg-background`}>
      <body className="antialiased">
        <BooksProvider todayIso={todayIso}>
          <div className="min-h-screen">
            <header className="border-b">
              <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 md:px-6 md:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)] lg:items-start">
                <div className="flex flex-col gap-3">
                  <p className="font-mono text-xs uppercase tracking-widest text-primary">
                    Finance Operations Workbench
                  </p>
                  <h1 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">
                    {"Why Profit Isn't Cash"}
                  </h1>
                  <p className="max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
                    Daily bookkeeping and monthly profit-to-cash analysis for small businesses.
                    Record transactions once; receivables, payables, financial statements,
                    cash-flow analysis, and history update from the same records.
                  </p>
                </div>
                <StorageNotice />
              </div>
              <WorkbenchNav />
            </header>

            <main className="mx-auto max-w-5xl px-4 py-10 md:px-6">{children}</main>

            <footer className="border-t">
              <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Sample records are labeled. Reports are calculated from the transaction list.
                  Records remain in this browser on this device and do not sync; use Records to
                  export or restore a backup.
                </p>
              </div>
            </footer>
          </div>
        </BooksProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
