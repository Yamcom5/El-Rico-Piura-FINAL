'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { staggerContainer } from '@/lib/v2/motion'
import { CategoryTabs } from '@/components/v2/category-tabs'
import { ProductCard } from '@/components/v2/product-card'
import { Input } from '@/components/v2/ui/input'
import type { CatalogCategory, CatalogProduct } from '@/lib/v2/catalog'

type MenuFilter = 'all' | 'discounts' | 'extras'

const FILTERS: Array<{ value: MenuFilter; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'discounts', label: 'Promos' },
  { value: 'extras', label: 'Con extras' },
]

type MenuBrowserProps = {
  categories: CatalogCategory[]
  products: CatalogProduct[]
}

export function MenuBrowser({ categories, products }: MenuBrowserProps) {
  const [selected, setSelected] = useState(categories[0]?.id ?? '')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<MenuFilter>('all')

  const categoryProducts = selected ? products.filter((product) => product.category_id === selected) : products
  const categoryName = categories.find((category) => category.id === selected)?.name
  const categoryImage = categoryProducts.find((product) => product.image_url)?.image_url
  const discountCount = categoryProducts.filter((product) => product.discount_percent > 0).length
  const extrasCount = categoryProducts.filter((product) => product.extras.length > 0).length

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return categoryProducts.filter((product) => {
      const matchesSearch = !term || product.name.toLowerCase().includes(term)
      const matchesFilter =
        filter === 'all' ||
        (filter === 'discounts' && product.discount_percent > 0) ||
        (filter === 'extras' && product.extras.length > 0)
      return matchesSearch && matchesFilter
    })
  }, [categoryProducts, search, filter])

  return (
    <div>
      <CategoryTabs
        categories={categories}
        selected={selected}
        onSelect={(id) => {
          setSelected(id)
          setFilter('all')
        }}
      />

      {categoryImage && (
        <div className="relative mt-4 h-32 overflow-hidden rounded-[var(--radius-v2)] sm:h-40">
          <Image src={categoryImage} alt="" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--brand-deep)] via-[var(--brand-deep)]/35 to-transparent" />
          <div className="absolute bottom-3 left-4">
            <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-white/70">Ahora viendo</p>
            <p className="font-display text-lg font-bold text-white">{categoryName}</p>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar plato"
            className="pl-9"
            aria-label="Buscar plato"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={cn(
                'font-display shrink-0 rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-wide transition',
                filter === item.value
                  ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                  : 'border-[var(--border-c)] bg-white text-[var(--brand-ink)] hover:border-[var(--brand)]',
              )}
            >
              {item.label}
              {item.value === 'discounts' && discountCount > 0 ? ` (${discountCount})` : null}
              {item.value === 'extras' && extrasCount > 0 ? ` (${extrasCount})` : null}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 text-center text-[var(--muted)]">No hay productos con esos filtros.</p>
      ) : (
        <motion.div
          key={selected}
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </motion.div>
      )}
    </div>
  )
}
