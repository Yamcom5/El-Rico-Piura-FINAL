'use client'

import { Sparkles, Utensils } from 'lucide-react'
import { PRODUCT_FLAVORS } from '@/lib/product-options'
import { cn } from '@/lib/utils'
import { Stepper } from '@/components/v2/ui/stepper'
import type { CatalogExtra } from '@/lib/v2/catalog'

type CustomizerFieldsProps = {
  flavor: string
  onFlavorChange: (flavor: string) => void
  extras: CatalogExtra[]
  extraQuantities: Record<string, number>
  onExtraChange: (extra: CatalogExtra, quantity: number) => void
}

/** Flavor picker + extras steppers — shared by the quick-add dialog and the product detail page. */
export function CustomizerFields({
  flavor,
  onFlavorChange,
  extras,
  extraQuantities,
  onExtraChange,
}: CustomizerFieldsProps) {
  return (
    <div className="space-y-5">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h4 className="font-display flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
            <Utensils className="h-4 w-4 text-[var(--brand)]" />
            Sabor
          </h4>
          <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--muted)]">
            Elige 1
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {PRODUCT_FLAVORS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onFlavorChange(option)}
              className={cn(
                'min-h-11 rounded-[var(--radius-v2)] border px-3 py-2 text-sm font-bold transition',
                flavor === option
                  ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                  : 'border-[var(--border-c)] bg-white text-[var(--ink)] hover:border-[var(--brand)]',
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h4 className="font-display flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
            <Sparkles className="h-4 w-4 text-[var(--brand)]" />
            Extras
          </h4>
          <span className="rounded-full border border-[var(--border-c)] px-2.5 py-1 text-xs font-bold text-[var(--muted)]">
            Opcional
          </span>
        </div>

        {extras.length === 0 ? (
          <p className="rounded-[var(--radius-v2)] border border-dashed border-[var(--border-c)] px-3 py-4 text-sm text-[var(--muted)]">
            Este producto no tiene extras configurados.
          </p>
        ) : (
          <div className="space-y-2">
            {extras.map((extra) => (
              <div
                key={extra.id}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-[var(--radius-v2)] border px-3 py-2.5',
                  extraQuantities[extra.id] ? 'border-[var(--brand)] bg-[var(--brand)]/5' : 'border-[var(--border-c)]',
                )}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--ink)]">{extra.name}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {extra.price > 0 ? `+ S/ ${extra.price.toFixed(2)}` : 'Gratis'}
                  </p>
                </div>
                <Stepper
                  value={extraQuantities[extra.id] || 0}
                  max={extra.max_quantity}
                  onChange={(next) => onExtraChange(extra, next)}
                  label={extra.name}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
