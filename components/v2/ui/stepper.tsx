import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/v2/ui/button'

type StepperProps = {
  value: number
  min?: number
  max?: number
  onChange: (next: number) => void
  label?: string
}

/** Reused by the extras selector now and the cart line quantity control in F2. */
export function Stepper({ value, min = 0, max = 99, onChange, label }: StepperProps) {
  return (
    <div className="inline-flex items-center gap-1 rounded-[var(--radius-v2)] border border-[var(--border-c)] p-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={label ? `Quitar ${label}` : 'Disminuir'}
      >
        <Minus className="h-3.5 w-3.5" />
      </Button>
      <span className="w-8 text-center text-sm font-bold">{value}</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={label ? `Agregar ${label}` : 'Aumentar'}
      >
        <Plus className="h-3.5 w-3.5" />
      </Button>
    </div>
  )
}
