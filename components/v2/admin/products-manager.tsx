'use client'

import { useMemo, useState } from 'react'
import { Edit2, Loader2, Plus, Trash2 } from 'lucide-react'
import type { AdminCategoryV2, AdminProductV2 } from '@/lib/v2/admin'
import { Button } from '@/components/v2/ui/button'
import { Input } from '@/components/v2/ui/input'
import { Textarea } from '@/components/v2/ui/textarea'

const PAGE_SIZE = 8

interface AdminExtraLite {
  id: string
  name: string
  price: number
}
interface ProductExtraLink {
  product_id: string
  extra_id: string
  max_quantity: number
}

type FormState = {
  name: string
  price: string
  category_id: string
  description: string
  image_url: string
  is_available: boolean
  extra_ids: string[]
  extra_quantities: Record<string, number>
}

const EMPTY_FORM: FormState = {
  name: '',
  price: '',
  category_id: '',
  description: '',
  image_url: '',
  is_available: true,
  extra_ids: [],
  extra_quantities: {},
}

type Props = {
  initialProducts: AdminProductV2[]
  initialCategories: AdminCategoryV2[]
  initialExtras: AdminExtraLite[]
  initialProductExtras: ProductExtraLink[]
}

export function ProductsManager({ initialProducts, initialCategories, initialExtras, initialProductExtras }: Props) {
  const [products, setProducts] = useState(initialProducts)
  const [categories, setCategories] = useState(initialCategories)
  const [extras, setExtras] = useState(initialExtras)
  const [productExtras, setProductExtras] = useState(initialProductExtras)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [formData, setFormData] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [page, setPage] = useState(1)

  const reload = async () => {
    const response = await fetch('/api/admin/products', { credentials: 'same-origin' })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'No se pudieron recargar los productos.')
    setProducts(data.products)
    setCategories(data.categories)
    setExtras(data.extras as AdminExtraLite[])
    setProductExtras(data.productExtras as ProductExtraLink[])
  }

  const handleAddNew = () => {
    setEditing(null)
    setFormData({ ...EMPTY_FORM, category_id: categories[0]?.id || '' })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleEdit = (product: AdminProductV2) => {
    setEditing(product.id)
    const linked = productExtras.filter((item) => item.product_id === product.id)
    setFormData({
      name: product.name,
      price: String(product.price),
      category_id: product.category_id,
      description: product.description || '',
      image_url: product.image_url || '',
      is_available: product.is_available,
      extra_ids: linked.map((item) => item.extra_id),
      extra_quantities: Object.fromEntries(linked.map((item) => [item.extra_id, item.max_quantity || 3])),
    })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleSave = async () => {
    setError('')
    setMessage('')

    if (!formData.name || !formData.price || !formData.category_id) {
      setError('Completa nombre, precio y categoría.')
      return
    }
    const price = Number(formData.price)
    if (!Number.isFinite(price) || price < 0) {
      setError('Ingresa un precio válido.')
      return
    }
    if (formData.image_url && !/^https?:\/\/.+/i.test(formData.image_url.trim())) {
      setError('La imagen debe ser una URL pública que empiece con http o https.')
      return
    }

    setSaving(true)
    try {
      const data = {
        name: formData.name,
        price,
        category_id: formData.category_id,
        description: formData.description,
        image_url: formData.image_url.trim(),
        is_available: formData.is_available,
      }

      const response = await fetch(editing ? `/api/admin/products/${editing}` : '/api/admin/products', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(data),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Error al guardar el producto.')

      const productId = editing || result.id
      if (productId) {
        const selected = new Set(formData.extra_ids)
        const current = productExtras.filter((item) => item.product_id === productId)

        await Promise.all([
          ...formData.extra_ids.map((extraId) =>
            fetch('/api/admin/product-extras', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify({
                product_id: productId,
                extra_id: extraId,
                max_quantity: formData.extra_quantities[extraId] || 3,
              }),
            }),
          ),
          ...current
            .filter((item) => !selected.has(item.extra_id))
            .map((item) =>
              fetch(`/api/admin/product-extras?productId=${productId}&extraId=${item.extra_id}`, {
                method: 'DELETE',
                credentials: 'same-origin',
              }),
            ),
        ])
      }

      await reload()
      setMessage(editing ? 'Producto actualizado.' : 'Producto creado.')
      setShowForm(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el producto.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este producto?')) return
    try {
      setError('')
      setMessage('')
      const response = await fetch(`/api/admin/products/${id}`, { method: 'DELETE', credentials: 'same-origin' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Error al eliminar el producto.')
      await reload()
      setMessage('Producto eliminado.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el producto.')
    }
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return products.filter((product) => {
      const matchesSearch =
        !term || product.name.toLowerCase().includes(term) || (product.description || '').toLowerCase().includes(term)
      const matchesCategory = categoryFilter === 'all' || product.category_id === categoryFilter
      const matchesAvailability =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'available' && product.is_available) ||
        (availabilityFilter === 'unavailable' && !product.is_available)
      return matchesSearch && matchesCategory && matchesAvailability
    })
  }, [products, search, categoryFilter, availabilityFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="space-y-6">
      {error && (
        <p className="rounded-[var(--radius-v2)] bg-[var(--status-cancelled)]/10 p-3 text-sm font-bold text-[var(--status-cancelled)]">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-[var(--radius-v2)] bg-[var(--status-delivered)]/10 p-3 text-sm font-bold text-[var(--status-delivered)]">
          {message}
        </p>
      )}

      {showForm ? (
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
          <h2 className="font-display mb-4 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
            {editing ? 'Editar producto' : 'Nuevo producto'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Nombre *</label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Precio *</label>
              <Input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Categoría *</label>
              <select
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="h-11 w-full rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 text-sm font-bold text-[var(--ink)]"
              >
                <option value="">Selecciona una categoría</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 self-end rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 py-2.5 text-sm font-bold text-[var(--ink)]">
              <input
                type="checkbox"
                checked={formData.is_available}
                onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                className="h-4 w-4"
              />
              Disponible
            </label>
          </div>

          <div className="mt-4 space-y-1.5">
            <label className="text-sm font-bold text-[var(--ink)]">URL de imagen</label>
            <Input
              type="url"
              value={formData.image_url}
              onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
              placeholder="https://..."
            />
          </div>

          <div className="mt-4 space-y-1.5">
            <label className="text-sm font-bold text-[var(--ink)]">Descripción</label>
            <Textarea
              className="min-h-24"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="mt-4 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
            <h3 className="mb-3 text-sm font-bold text-[var(--ink)]">Extras disponibles</h3>
            {extras.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Primero registra extras en el módulo Extras.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {extras.map((extra) => {
                  const checked = formData.extra_ids.includes(extra.id)
                  return (
                    <div key={extra.id} className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white px-3 py-3 text-sm">
                      <label className="flex items-center justify-between gap-3">
                        <span>
                          <span className="font-bold text-[var(--ink)]">{extra.name}</span>
                          <span className="ml-2 text-[var(--muted)]">S/ {Number(extra.price).toFixed(2)}</span>
                        </span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              extra_ids: e.target.checked
                                ? [...formData.extra_ids, extra.id]
                                : formData.extra_ids.filter((id) => id !== extra.id),
                              extra_quantities: e.target.checked
                                ? { ...formData.extra_quantities, [extra.id]: formData.extra_quantities[extra.id] || 3 }
                                : Object.fromEntries(Object.entries(formData.extra_quantities).filter(([id]) => id !== extra.id)),
                            })
                          }
                        />
                      </label>
                      {checked && (
                        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_100px] sm:items-center">
                          <p className="text-xs text-[var(--muted)]">Cantidad máxima por pedido.</p>
                          <Input
                            type="number"
                            min={1}
                            max={99}
                            value={formData.extra_quantities[extra.id] || 3}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                extra_quantities: {
                                  ...formData.extra_quantities,
                                  [extra.id]: Math.max(1, Math.min(99, Number(e.target.value || 1))),
                                },
                              })
                            }
                            aria-label={`Cantidad máxima de ${extra.name}`}
                          />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="mt-5 flex gap-3">
            <Button onClick={handleSave} disabled={saving} className="flex-1">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? 'Guardando…' : 'Guardar'}
            </Button>
            <Button variant="outline" onClick={() => setShowForm(false)} disabled={saving} className="flex-1">
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-4 sm:grid-cols-[1fr_200px_180px_auto]">
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Buscar producto"
            />
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setPage(1)
              }}
              className="h-11 rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 text-sm font-bold text-[var(--ink)]"
            >
              <option value="all">Todas las categorías</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <select
              value={availabilityFilter}
              onChange={(e) => {
                setAvailabilityFilter(e.target.value)
                setPage(1)
              }}
              className="h-11 rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 text-sm font-bold text-[var(--ink)]"
            >
              <option value="all">Todos los estados</option>
              <option value="available">Disponibles</option>
              <option value="unavailable">No disponibles</option>
            </select>
            <Button onClick={handleAddNew}>
              <Plus className="h-4 w-4" />
              Nuevo
            </Button>
          </div>

          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
            <div className="border-b border-[var(--border-c)] p-4">
              <p className="font-bold text-[var(--ink)]">
                {filtered.length} de {products.length} productos
              </p>
            </div>

            {visible.length === 0 ? (
              <p className="p-10 text-center text-[var(--muted)]">No hay productos con esos filtros.</p>
            ) : (
              <div className="divide-y divide-[var(--border-c)]">
                {visible.map((product) => (
                  <div key={product.id} className="grid gap-3 p-4 sm:grid-cols-[1fr_120px_160px_100px_auto] sm:items-center">
                    <p className="font-bold text-[var(--ink)]">{product.name}</p>
                    <p className="text-sm text-[var(--muted)]">S/ {product.price.toFixed(2)}</p>
                    <p className="text-sm text-[var(--muted)]">
                      {categories.find((category) => category.id === product.category_id)?.name || '-'}
                    </p>
                    <span
                      className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                        product.is_available ? 'bg-[var(--status-delivered)]' : 'bg-[var(--muted-2)]'
                      }`}
                    >
                      {product.is_available ? 'Disponible' : 'No disponible'}
                    </span>
                    <div className="flex gap-2 justify-self-end">
                      <Button size="sm" variant="outline" onClick={() => handleEdit(product)} aria-label={`Editar ${product.name}`}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDelete(product.id)} aria-label={`Eliminar ${product.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-c)] p-4">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
                Anterior
              </Button>
              <span className="text-sm text-[var(--muted)]">
                Página {page} de {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
