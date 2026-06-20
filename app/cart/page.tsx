'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ShoppingBag, Trash2 } from 'lucide-react'
import { useCartV2 } from '@/lib/v2/cart-context'
import { Stepper } from '@/components/v2/ui/stepper'
import { Button } from '@/components/v2/ui/button'
import { SectionHeading } from '@/components/v2/section-heading'

export default function V2CartPage() {
  const { lines, subtotal, setQuantity, removeLine, clear } = useCartV2()

  if (lines.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--brand)]">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-6 text-2xl sm:text-3xl">Tu carrito está vacío</h1>
        <p className="mt-2 text-[var(--muted)]">Explora la carta y elige tus platos favoritos.</p>
        <Button asChild className="mt-6" size="lg">
          <Link href="/menu">Ver el menú</Link>
        </Button>
      </main>
    )
  }

  const handleClearCart = () => {
    if (confirm('¿Vaciar todo el carrito?')) clear()
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <SectionHeading eyebrow="Carrito" title="Tu pedido" align="left" className="mb-0" />
        <button
          type="button"
          onClick={handleClearCart}
          className="text-sm font-bold text-[var(--muted)] transition hover:text-[var(--status-cancelled)]"
        >
          Vaciar carrito
        </button>
      </div>

      <div className="space-y-3">
        {lines.map((line) => (
          <div
            key={line.cartKey}
            className="flex gap-4 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-4"
          >
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-v2)] bg-[var(--surface-2)]">
              {line.imageUrl ? (
                <Image src={line.imageUrl} alt={line.productName} fill sizes="80px" className="object-cover" />
              ) : null}
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-bold text-[var(--ink)]">{line.productName}</h3>
                <button
                  type="button"
                  onClick={() => removeLine(line.cartKey)}
                  className="shrink-0 text-[var(--muted)] transition hover:text-[var(--status-cancelled)]"
                  aria-label={`Quitar ${line.productName} del carrito`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {line.optionsLabel && <p className="mt-0.5 text-sm text-[var(--muted)]">{line.optionsLabel}</p>}

              <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                <Stepper
                  value={line.quantity}
                  min={1}
                  onChange={(next) => setQuantity(line.cartKey, next)}
                  label={line.productName}
                />
                <span className="font-bold text-[var(--brand-ink)]">
                  S/ {(line.unitPrice * line.quantity).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-5">
        <div className="flex justify-between text-sm text-[var(--muted)]">
          <span>Subtotal</span>
          <span className="font-bold text-[var(--ink)]">S/ {subtotal.toFixed(2)}</span>
        </div>
        <p className="mt-1 text-xs text-[var(--muted)]">El costo de envío se calcula en el siguiente paso.</p>

        <Button asChild size="lg" className="mt-4 w-full">
          <Link href="/checkout">Continuar al pago</Link>
        </Button>
        <Button asChild variant="ghost" className="mt-2 w-full">
          <Link href="/menu">Seguir explorando el menú</Link>
        </Button>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-c)] bg-white p-3 shadow-[0_-10px_30px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-1">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Subtotal</p>
            <p className="text-lg font-bold text-[var(--brand-ink)]">S/ {subtotal.toFixed(2)}</p>
          </div>
          <Button asChild size="lg" className="shrink-0">
            <Link href="/checkout">Continuar al pago</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
