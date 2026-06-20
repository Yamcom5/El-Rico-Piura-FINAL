import { Check } from 'lucide-react'

const STEPS = [
  { key: 'pending', label: 'Recibido' },
  { key: 'confirmed', label: 'Confirmado' },
  { key: 'preparing', label: 'Preparación' },
  { key: 'in_transit', label: 'En camino' },
  { key: 'delivered', label: 'Entregado' },
]

export function OrderTracker({ status }: { status: string }) {
  if (status === 'cancelled') {
    return (
      <div className="rounded-[var(--radius-v2)] border border-[var(--status-cancelled)]/30 bg-[var(--status-cancelled)]/5 p-4 text-sm font-bold text-[var(--status-cancelled)]">
        Este pedido fue cancelado.
      </div>
    )
  }

  const currentIndex = Math.max(0, STEPS.findIndex((step) => step.key === status))

  return (
    <div className="grid gap-4 sm:grid-cols-5">
      {STEPS.map((step, index) => {
        const active = index <= currentIndex
        return (
          <div key={step.key} className="flex items-center gap-3 sm:block">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                active ? 'bg-[var(--brand)] text-white' : 'bg-[var(--surface-2)] text-[var(--muted)]'
              }`}
            >
              {active ? <Check className="h-4 w-4" /> : index + 1}
            </span>
            <p className={`text-sm font-bold sm:mt-2 ${active ? 'text-[var(--ink)]' : 'text-[var(--muted)]'}`}>
              {step.label}
            </p>
          </div>
        )
      })}
    </div>
  )
}
