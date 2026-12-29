export function ProofSection({
  id,
  title,
  lead,
  children,
}: {
  id: string
  title: string
  lead?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="flex scroll-mt-8 flex-col gap-6 border-t pt-12"
    >
      <div className="flex max-w-3xl flex-col gap-2">
        <h2 id={`${id}-heading`} className="text-balance text-2xl font-semibold tracking-tight">
          {title}
        </h2>
        {lead && <p className="text-pretty leading-relaxed text-muted-foreground">{lead}</p>}
      </div>
      {children}
    </section>
  )
}

export function CashEffect({ cents }: { cents: number }) {
  const word = cents > 0 ? 'adds cash' : cents < 0 ? 'absorbs cash' : 'no cash effect'
  const tone = cents > 0 ? 'text-primary' : cents < 0 ? 'text-destructive' : 'text-muted-foreground'
  return <span className={`text-xs font-medium ${tone}`}>{word}</span>
}
