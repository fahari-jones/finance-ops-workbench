'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export const WORKBENCH_PAGES = [
  { href: '/today', label: 'Today', hint: 'Enter the day once' },
  { href: '/month', label: 'Month', hint: 'Answer, bridge, decisions' },
  { href: '/history', label: 'History', hint: 'Months and years' },
  { href: '/records', label: 'Records', hint: 'Backup and storage' },
] as const

export function WorkbenchNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Workbench pages" className="border-t">
      <div className="mx-auto flex max-w-5xl flex-wrap gap-2 px-4 py-3 md:px-6">
        {WORKBENCH_PAGES.map((page) => {
          const active = pathname === page.href || (pathname === '/' && page.href === '/today')
          return (
            <Link
              key={page.href}
              href={page.href}
              aria-current={active ? 'page' : undefined}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background hover:bg-muted'
              }`}
            >
              {page.label}
              <span className={`ml-2 hidden text-xs font-normal sm:inline ${active ? 'opacity-80' : 'text-muted-foreground'}`}>
                {page.hint}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
