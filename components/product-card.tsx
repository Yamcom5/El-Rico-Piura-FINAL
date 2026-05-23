'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCart } from '@/lib/cart-context'
import { PRODUCT_FLAVORS } from '@/lib/product-options'
import type { ProductExtraOption } from '@/lib/products'
import { Check, Eye, Minus, Plus, ShoppingBag } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'

interface ProductCardProps {
  id: string
  name: string
  description?: string
  price: number
  original_price?: number
  discount_percent?: number
  image_url?: string
  extras?: ProductExtraOption[]
}

export function ProductCard({
  id,
  name,
  description,
  price,
  original_price,
  discount_percent,
  image_url,
  extras = [],
}: ProductCardProps) {
  const { addItem } = useCart()
  const [open, setOpen] = useState(false)
  const [selectedFlavor, setSelectedFlavor] = useState(PRODUCT_FLAVORS[0])
  const [selectedExtras, setSelectedExtras] = useState<Record<string, number>>({})
  const [added, setAdded] = useState(false)

  const selectedExtraItems = useMemo(
    () =>
      extras
        .map((extra) => ({ ...extra, quantity: selectedExtras[extra.id] || 0 }))
        .filter((extra) => extra.quantity > 0),
    [extras, selectedExtras],
  )

  const extrasTotal = selectedExtraItems.reduce((sum, extra) => sum + extra.price * extra.quantity, 0)
  const total = price + extrasTotal
  const discount = Math.max(0, Math.round(discount_percent || 0))

  const updateExtra = (extra: ProductExtraOption, nextQuantity: number) => {
    const quantity = Math.max(0, Math.min(extra.max_quantity, nextQuantity))
    setSelectedExtras((current) => {
      const next = { ...current }
      if (quantity === 0) delete next[extra.id]
      else next[extra.id] = quantity
      return next
    })
  }

  const handleAddToCart = () => {
    const extrasLabel = selectedExtraItems
      .map((extra) => `${extra.name}${extra.quantity > 1 ? ` x${extra.quantity}` : ''}`)
      .join(', ')
    const optionsLabel = [
      `Sabor: ${selectedFlavor}`,
      extrasLabel ? `Extras: ${extrasLabel}` : '',
    ]
      .filter(Boolean)
      .join(' | ')

    addItem({
      productId: id,
      cartKey: `${id}:${selectedFlavor}:${selectedExtraItems
        .map((extra) => `${extra.id}x${extra.quantity}`)
        .sort()
        .join(',')}`,
      productName: name,
      price: total,
      quantity: 1,
      image_url: image_url || '',
      optionsLabel,
      extras: selectedExtraItems.map((extra) => ({ id: extra.id, quantity: extra.quantity })),
    })

    setAdded(true)
    setOpen(false)
    setTimeout(() => setAdded(false), 1800)
  }

  return (
    <>
      <article className="group relative grid min-h-44 grid-cols-[38%_1fr] overflow-hidden rounded-xl border bg-zinc-950 text-white shadow-lg shadow-primary/10 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/15">
        <div className="relative min-h-44 overflow-hidden bg-zinc-900">
          {image_url ? (
            <img
              src={image_url}
              alt={name}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-zinc-800 to-zinc-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-zinc-950/35" />
          {discount > 0 && (
            <div className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-sm font-black text-zinc-950 shadow">
              -{discount}%
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col p-4 sm:p-5">
          <h3 className="line-clamp-2 text-lg font-black leading-tight text-white">
            {name}
          </h3>
          {description && (
            <p className="mt-2 line-clamp-3 text-sm leading-snug text-zinc-200">
              {description}
            </p>
          )}

          <div className="mt-auto flex items-end justify-between gap-3 pt-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-xl font-black text-white">S/ {price.toFixed(2)}</span>
              {discount > 0 && original_price && (
                <span className="text-sm text-zinc-400 line-through">
                  S/ {original_price.toFixed(2)}
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                asChild
                type="button"
                size="icon"
                variant="outline"
                className="h-11 w-11 rounded-full border-white/70 bg-transparent text-white hover:bg-white hover:text-zinc-950"
                aria-label={`Ver detalle de ${name}`}
                title={`Ver detalle de ${name}`}
              >
                <Link href={`/product/${id}`}>
                  <Eye className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                type="button"
                size="icon"
                onClick={() => setOpen(true)}
                className="h-11 w-11 rounded-full bg-white text-zinc-950 shadow-lg shadow-black/20 hover:bg-amber-100"
                aria-label={`Personalizar ${name}`}
                title={`Personalizar ${name}`}
              >
                {added ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
              </Button>
            </div>
          </div>
        </div>
      </article>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="grid h-[calc(100dvh-2rem)] max-h-[860px] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="relative min-h-36 shrink-0 justify-end overflow-hidden bg-zinc-950 px-5 pb-5 pt-12 text-left text-white sm:min-h-44 sm:px-6 sm:pb-6 sm:pt-14">
            {image_url ? (
              <img
                src={image_url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover opacity-55"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/65 to-zinc-950/10" />
            <div className="relative z-10 space-y-2">
              {discount > 0 && (
                <div className="inline-flex rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-zinc-950">
                  -{discount}% por categoria
                </div>
              )}
              <DialogTitle className="text-2xl font-black leading-tight text-white">{name}</DialogTitle>
              <DialogDescription className="max-w-md text-sm leading-6 text-zinc-100">
                Personaliza tu plato antes de enviarlo al carrito.
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border bg-background p-3">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Plato</p>
                <p className="mt-1 text-base font-black text-foreground">S/ {price.toFixed(2)}</p>
              </div>
              <div className="rounded-xl border bg-background p-3">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Extras</p>
                <p className="mt-1 text-base font-black text-foreground">
                  {selectedExtraItems.length} seleccionados
                </p>
              </div>
              <div className="rounded-xl border bg-primary/10 p-3">
                <p className="text-xs font-semibold uppercase text-primary">Total</p>
                <p className="mt-1 text-base font-black text-primary">S/ {total.toFixed(2)}</p>
              </div>
            </div>

            <div className="rounded-xl border bg-muted/30 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">Sabor</h4>
                <span className="text-xs font-medium text-muted-foreground">Elige 1</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PRODUCT_FLAVORS.map((flavor) => (
                  <button
                    key={flavor}
                    type="button"
                    onClick={() => setSelectedFlavor(flavor)}
                    className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                      selectedFlavor === flavor
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background hover:bg-muted'
                    }`}
                  >
                    {flavor}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border bg-muted/30 p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-foreground">Agranda tu combo</h4>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Elige extras disponibles para este producto.
                  </p>
                </div>
                <span className="rounded-full border bg-background px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  Opcional
                </span>
              </div>
              <div className="space-y-2">
                {extras.length === 0 && (
                  <p className="rounded-lg border border-dashed bg-background px-3 py-4 text-sm text-muted-foreground">
                    Este producto no tiene extras configurados.
                  </p>
                )}
                {extras.map((extra) => {
                  const quantity = selectedExtras[extra.id] || 0

                  return (
                    <div
                      key={extra.id}
                      className={`grid grid-cols-[56px_1fr] gap-3 rounded-xl border px-3 py-3 text-sm transition sm:grid-cols-[60px_1fr_auto] sm:items-center ${
                        quantity > 0
                          ? 'border-primary bg-primary/10 shadow-sm'
                          : 'border-border bg-background hover:border-primary/40 hover:bg-background'
                      }`}
                    >
                      <div className="h-14 w-14 overflow-hidden rounded-xl border bg-muted sm:h-16 sm:w-16">
                        {extra.image_url ? (
                          <img src={extra.image_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                            Extra
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-start justify-between gap-2 sm:block">
                          <p className="font-semibold leading-tight text-foreground">{extra.name}</p>
                          <p className="shrink-0 text-sm font-semibold text-primary sm:mt-1">
                            {extra.price > 0 ? `+ S/ ${extra.price.toFixed(2)}` : 'Gratis'}
                          </p>
                        </div>
                        {extra.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{extra.description}</p>
                        )}
                      </div>
                      {quantity > 0 ? (
                        <div className="col-span-2 flex items-center justify-end rounded-xl border bg-background p-1 sm:col-span-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-9 w-9 rounded-lg text-primary hover:bg-primary hover:text-primary-foreground"
                            onClick={() => updateExtra(extra, quantity - 1)}
                            aria-label={`Quitar ${extra.name}`}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="w-10 text-center font-black">{quantity}</span>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-9 w-9 rounded-lg text-primary hover:bg-primary hover:text-primary-foreground"
                            onClick={() => updateExtra(extra, quantity + 1)}
                            aria-label={`Agregar ${extra.name}`}
                            disabled={quantity >= extra.max_quantity}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="col-span-2 h-10 w-full rounded-xl border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground sm:col-span-1 sm:w-10"
                          onClick={() => updateExtra(extra, 1)}
                          aria-label={`Agregar ${extra.name}`}
                        >
                          <Plus className="h-5 w-5" />
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-xl border bg-background p-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Plato</span>
                <span className="font-semibold">S/ {price.toFixed(2)}</span>
              </div>
              {extrasTotal > 0 && (
                <div className="mt-2 flex justify-between text-sm">
                  <span className="text-muted-foreground">Extras</span>
                  <span className="font-semibold">S/ {extrasTotal.toFixed(2)}</span>
                </div>
              )}
              <div className="mt-3 flex justify-between border-t pt-3 text-lg font-black">
                <span>Total</span>
                <span className="text-primary">S/ {total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <DialogFooter className="grid shrink-0 grid-cols-1 gap-2 border-t bg-background/95 px-5 py-4 shadow-[0_-12px_30px_rgba(0,0,0,0.08)] sm:grid-cols-[auto_1fr] sm:px-6">
            <Button variant="outline" onClick={() => setOpen(false)} className="sm:w-32">
              Cancelar
            </Button>
            <Button onClick={handleAddToCart} className="gap-2 sm:justify-center">
              <ShoppingBag className="h-4 w-4" />
              Agregar - S/ {total.toFixed(2)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
