import { Clock3, ShieldCheck, Truck, UtensilsCrossed } from 'lucide-react'
import { Reveal } from '@/components/v2/reveal'

const BADGES = [
  { icon: UtensilsCrossed, label: 'Cocina piurana real' },
  { icon: Truck, label: 'Entrega rápida' },
  { icon: ShieldCheck, label: 'Pago seguro' },
  { icon: Clock3, label: 'Listo en minutos' },
]

export function TrustBadges() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {BADGES.map((badge, index) => (
        <Reveal key={badge.label} delay={index * 0.08} className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--brand)]">
            <badge.icon className="h-6 w-6" />
          </span>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{badge.label}</p>
        </Reveal>
      ))}
    </div>
  )
}
