import { Button } from '@/components/ui/button'
import { SCENARIOS, type ScenarioId } from '@/lib/receivables'

export function ScenarioPicker({
  selected,
  onSelect,
}: {
  selected: ScenarioId
  onSelect: (id: ScenarioId) => void
}) {
  return (
    <section aria-labelledby="scenario-heading" className="flex flex-col gap-3">
      <h3 id="scenario-heading" className="text-sm font-semibold">
        Sample scenario
      </h3>
      <div role="group" aria-labelledby="scenario-heading" className="flex flex-wrap gap-2">
        {SCENARIOS.map((s) => {
          const active = s.id === selected
          return (
            <Button
              key={s.id}
              type="button"
              variant={active ? 'default' : 'outline'}
              aria-pressed={active}
              onClick={() => onSelect(s.id)}
              className="h-10 px-4"
            >
              {s.label}
            </Button>
          )
        })}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Typical month shows an early warning. Stress test shows what happens when nobody acts.
      </p>
    </section>
  )
}
