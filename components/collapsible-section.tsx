import type { ReactNode } from 'react'

/**
 * Long detail lives behind a summary line. The reader opens what they want
 * to look at; nothing forces a scroll through years of records.
 */
export function CollapsibleSection({
  id,
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  id: string
  title: string
  summary?: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  return (
    <details id={id} open={defaultOpen} className="scroll-mt-8 rounded-md border">
      <summary className="cursor-pointer px-5 py-4">
        <span className="text-lg font-semibold tracking-tight">{title}</span>
        {summary ? (
          <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{summary}</span>
        ) : null}
      </summary>
      <div className="flex flex-col gap-6 border-t px-5 py-5">{children}</div>
    </details>
  )
}
