import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google'
import { connection } from 'next/server'
import { BooksProvider } from '@/components/books-context'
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
    'One set of books, four pages: enter the day once on Today, read the Month analysis with its year totalled, compare History across months and years, and keep Records backed up. Every report is calculated from the transaction list.',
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
              <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-8 md:px-6 md:py-10">
                <p className="font-mono text-xs uppercase tracking-widest text-primary">
                  Finance Operations Workbench
                </p>
                <h1 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">
                  {"Why Profit Isn't Cash"}
                </h1>
                <p className="max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
                  Built for the person who has to decide, using the numbers accounting keeps
                  honest. One set of books — pick the page you need.
                </p>
              </div>
              <WorkbenchNav />
            </header>

            <main className="mx-auto max-w-5xl px-4 py-10 md:px-6">{children}</main>

            <footer className="border-t">
              <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Sample records are labeled. Enter each event once; every report is calculated
                  from the transaction list. Records stay only in this browser on this device and
                  do not sync; export a backup on the Records page to keep them. Built to prove
                  why profit isn&apos;t cash.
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
