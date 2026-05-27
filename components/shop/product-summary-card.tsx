'use client'

import { Button } from '@/components/ui/button'
import { Check, Eye, Plus } from 'lucide-react'
import Link from 'next/link'

interface ProductSummaryCardProps {
  id: string
  name: string
  description?: string
  price: number
  originalPrice?: number
  discount: number
  imageUrl?: string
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
  added,
  onCustomize,
}: ProductSummaryCardProps) {
  return (
    <article className="group relative grid min-h-44 grid-cols-[38%_1fr] overflow-hidden rounded-xl border bg-zinc-950 text-white shadow-lg shadow-primary/10 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/15">
      <div className="relative min-h-44 overflow-hidden bg-zinc-900">
        {imageUrl ? (
          <img
            src={imageUrl}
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
        <h3 className="line-clamp-2 text-lg font-black leading-tight text-white">{name}</h3>
        {description && (
          <p className="mt-2 line-clamp-3 text-sm leading-snug text-zinc-200">{description}</p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-xl font-black text-white">S/ {price.toFixed(2)}</span>
            {discount > 0 && originalPrice && (
              <span className="text-sm text-zinc-400 line-through">S/ {originalPrice.toFixed(2)}</span>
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
              onClick={onCustomize}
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
  )
}
