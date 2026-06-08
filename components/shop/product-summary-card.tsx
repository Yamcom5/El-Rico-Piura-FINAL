'use client'

import { Button } from '@/components/ui/button'
import { Check, Eye, Plus, Sparkles } from 'lucide-react'
import Link from 'next/link'

interface ProductSummaryCardProps {
  id: string
  name: string
  description?: string
  price: number
  originalPrice?: number
  discount: number
  imageUrl?: string
  extrasCount?: number
  added: boolean
  onCustomize: () => void
}

export function ProductSummaryCard({
  id,
  name,
  description,
  price,
  originalPrice,
  discount,
  imageUrl,
  extrasCount = 0,
  added,
  onCustomize,
}: ProductSummaryCardProps) {
  return (
    <article className="menu-card group flex min-h-[430px] flex-col overflow-hidden bg-card">
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-950">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/42 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {discount > 0 && (
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-black text-secondary-foreground shadow">
              -{discount}%
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-black text-foreground shadow">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Fresco
          </span>
        </div>
        <div className="absolute bottom-3 left-3 rounded-xl bg-white/95 px-3 py-2 text-foreground shadow-lg backdrop-blur">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-primary">Personalizable</p>
          <p className="text-sm font-black">{extrasCount > 0 ? `${extrasCount} extras` : 'Sabor a elegir'}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-2xl font-black leading-tight text-foreground">{name}</h3>
          {description && (
            <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-base leading-6 text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        <div className="mt-auto space-y-4 pt-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">Precio</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="text-3xl font-black leading-none text-primary">S/ {price.toFixed(2)}</span>
                {discount > 0 && originalPrice && (
                  <span className="text-sm text-muted-foreground line-through">S/ {originalPrice.toFixed(2)}</span>
                )}
              </div>
            </div>
            <Button
              asChild
              type="button"
              size="icon"
              variant="outline"
              className="h-12 w-12 rounded-xl"
              aria-label={`Ver detalle de ${name}`}
              title={`Ver detalle de ${name}`}
            >
              <Link href={`/product/${id}`}>
                <Eye className="h-5 w-5" />
              </Link>
            </Button>
          </div>

          <Button
            type="button"
            onClick={onCustomize}
            className="commerce-cta h-12 w-full text-base"
            aria-label={`Personalizar ${name}`}
          >
            {added ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            {added ? 'Agregado' : 'Agregar al pedido'}
          </Button>
            </div>
      </div>
    </article>
  )
}
