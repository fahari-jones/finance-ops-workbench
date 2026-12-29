'use client'

import { CircleAlert } from 'lucide-react'

export const fieldInputClass =
  'h-10 w-full min-w-0 rounded-sm border border-input bg-background px-3 text-base text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-dashed aria-invalid:border-destructive md:text-sm'

export function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm leading-relaxed text-destructive">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </p>
  )
}

export function MoneyInput({
  id,
  label,
  value,
  error,
  onChange,
  allowNegative = false,
  hideLabel = false,
  hint,
}: {
  id: string
  label: string
  value: string
  error?: string
  onChange: (value: string) => void
  allowNegative?: boolean
  hideLabel?: boolean
  hint?: string
}) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm font-medium'}>
        {label}
      </label>
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-sm text-muted-foreground"
        >
          $
        </span>
        <input
          id={id}
          type="text"
          // iOS decimal keypads have no minus key, so fields that accept negatives use text.
          inputMode={allowNegative ? 'text' : 'decimal'}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`${fieldInputClass} pl-7 text-right font-mono tabular-nums`}
        />
      </div>
      {hint && (
        <p id={hintId} className="text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      )}
      {error && <FieldError id={errorId} message={error} />}
    </div>
  )
}
