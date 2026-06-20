'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Check, Plus, Search, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { getCatalog, type CatalogProduct } from '@/lib/v2/catalog'
import { useProductCustomizer } from '@/lib/v2/use-product-customizer'
import { ProductCustomizerDialog } from '@/components/v2/product-customizer-dialog'
import { Input } from '@/components/v2/ui/input'

function HeaderSearchResult({ product }: { product: CatalogProduct }) {
  const [open, setOpen] = useState(false)
  const customizer = useProductCustomizer(product)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid w-full grid-cols-[56px_1fr_auto] items-center gap-3 rounded-[var(--radius-v2)] p-2 text-left transition hover:bg-[var(--surface-2)]"
      >
        <div className="relative h-14 w-14 overflow-hidden rounded-[var(--radius-v2)] bg-[var(--surface-2)]">
          {product.image_url && (
            <Image src={product.image_url} alt="" fill sizes="56px" className="object-cover" />
          )}
        </div>
        <div className="min-w-0">
          <p className="line-clamp-1 font-bold text-[var(--ink)]">{product.name}</p>
          <div className="mt-0.5 flex items-center gap-2">
            <span className="font-bold text-[var(--brand-ink)]">S/ {product.price.toFixed(2)}</span>
            {product.original_price && (
              <span className="text-xs text-[var(--muted-2)] line-through">
                S/ {product.original_price.toFixed(2)}
              </span>
            )}
          </div>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--brand)]">
          {customizer.justAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </span>
      </button>
      <ProductCustomizerDialog open={open} onOpenChange={setOpen} product={product} customizer={customizer} />
    </>
  )
}

export function HeaderSearch() {
  const pathname = usePathname()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setOpen(false)
    setQuery('')
  }, [pathname])

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open || loaded || loading) return
    let active = true
    setLoading(true)
    setError('')

    ;(async () => {
      try {
        const supabase = createClient()
        const catalog = await getCatalog(supabase)
        if (!active) return
        setProducts(catalog.products)
        setLoaded(true)
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo.')
      } finally {
        if (active) setLoading(false)
      }
    })()

    return () => {
      active = false
    }
    // Only re-run when the panel opens — `loading`/`loaded` are read for the guard above, not as
    // triggers. Including them here would make setLoading(true) immediately re-fire this effect's
    // cleanup, flipping `active` to false before the fetch resolves and leaving loading stuck true.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 0)
  }, [open])

  const normalizedQuery = query.trim().toLowerCase()
  const results = useMemo(() => {
    const base = normalizedQuery
      ? products.filter((product) =>
          `${product.name} ${product.description ?? ''}`.toLowerCase().includes(normalizedQuery),
        )
      : products
    return base.slice(0, 6)
  }, [products, normalizedQuery])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? 'Cerrar búsqueda' : 'Buscar productos'}
        aria-expanded={open}
        className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-v2)] text-[var(--brand-deep)] transition hover:bg-[var(--surface-2)]"
      >
        {open ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(92vw,420px)] overflow-hidden rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white shadow-xl">
          <div className="border-b border-[var(--border-c)] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar plato, combo, bebida…"
                className="pl-9"
                aria-label="Buscar productos"
              />
            </div>
          </div>

          <div className="max-h-[420px] overflow-y-auto p-2">
            {loading && (
              <p className="px-3 py-6 text-center text-sm font-bold text-[var(--muted)]">Cargando productos…</p>
            )}
            {error && !loading && (
              <p className="px-3 py-6 text-center text-sm font-bold text-[var(--status-cancelled)]">{error}</p>
            )}
            {!loading && !error && results.length === 0 && (
              <p className="px-3 py-6 text-center text-sm font-bold text-[var(--muted)]">No encontramos productos.</p>
            )}
            {!loading &&
              !error &&
              results.map((product) => <HeaderSearchResult key={product.id} product={product} />)}
          </div>
        </div>
      )}
    </div>
  )
}
