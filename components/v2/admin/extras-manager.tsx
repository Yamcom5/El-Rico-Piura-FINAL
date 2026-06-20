'use client'

import { useMemo, useState } from 'react'
import { Edit2, ImageIcon, Loader2, Plus, Trash2 } from 'lucide-react'
import type { AdminExtraV2 } from '@/lib/v2/admin'
import { Button } from '@/components/v2/ui/button'
import { Input } from '@/components/v2/ui/input'
import { Textarea } from '@/components/v2/ui/textarea'

type QuantityMap = Record<string, number>
type LiteRef = { id: string; name: string }
type ProductRef = LiteRef & { category_id: string }

type FormState = {
  name: string
  description: string
  price: string
  image_url: string
  is_active: boolean
}
const EMPTY_FORM: FormState = { name: '', description: '', price: '', image_url: '', is_active: true }

type Props = {
  initialExtras: AdminExtraV2[]
  initialCategories: LiteRef[]
  initialProducts: ProductRef[]
  initialCategoryLinks: Array<{ category_id: string; extra_id: string; max_quantity: number }>
  initialProductLinks: Array<{ product_id: string; extra_id: string; max_quantity: number }>
}

export function ExtrasManager({
  initialExtras,
  initialCategories,
  initialProducts,
  initialCategoryLinks,
  initialProductLinks,
}: Props) {
  const [extras, setExtras] = useState(initialExtras)
  const [categories, setCategories] = useState(initialCategories)
  const [products, setProducts] = useState(initialProducts)
  const [categoryLinks, setCategoryLinks] = useState(initialCategoryLinks)
  const [productLinks, setProductLinks] = useState(initialProductLinks)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [formData, setFormData] = useState<FormState>(EMPTY_FORM)
  const [selectedCategories, setSelectedCategories] = useState<QuantityMap>({})
  const [selectedProducts, setSelectedProducts] = useState<QuantityMap>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const productsByCategory = useMemo(() => {
    return products.reduce<Record<string, ProductRef[]>>((groups, product) => {
      groups[product.category_id] = groups[product.category_id] || []
      groups[product.category_id].push(product)
      return groups
    }, {})
  }, [products])

  const reload = async () => {
    const response = await fetch('/api/admin/extras', { credentials: 'same-origin' })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'No se pudieron recargar los extras.')
    setExtras(data.extras)
    setCategories(data.categories)
    setProducts(data.products)
    setCategoryLinks(data.categoryLinks)
    setProductLinks(data.productLinks)
  }

  const resetForm = () => {
    setEditing(null)
    setFormData(EMPTY_FORM)
    setSelectedCategories({})
    setSelectedProducts({})
    setError('')
    setMessage('')
  }

  const openNew = () => {
    resetForm()
    setShowForm(true)
  }

  const handleEdit = (extra: AdminExtraV2) => {
    setEditing(extra.id)
    setFormData({
      name: extra.name,
      description: extra.description || '',
      price: String(extra.price),
      image_url: extra.image_url || '',
      is_active: extra.is_active,
    })
    setSelectedCategories(
      Object.fromEntries(categoryLinks.filter((link) => link.extra_id === extra.id).map((link) => [link.category_id, link.max_quantity || 3])),
    )
    setSelectedProducts(
      Object.fromEntries(productLinks.filter((link) => link.extra_id === extra.id).map((link) => [link.product_id, link.max_quantity || 3])),
    )
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const toggleAssignment = (current: QuantityMap, id: string) => {
    const next = { ...current }
    if (next[id]) delete next[id]
    else next[id] = 3
    return next
  }

  const setAssignmentQuantity = (current: QuantityMap, id: string, value: string) => ({
    ...current,
    [id]: Math.max(1, Math.min(99, Number(value) || 1)),
  })

  const syncAssignments = async (extraId: string) => {
    const response = await fetch('/api/admin/extra-assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        extra_id: extraId,
        categories: Object.entries(selectedCategories).map(([id, max_quantity]) => ({ id, max_quantity })),
        products: Object.entries(selectedProducts).map(([id, max_quantity]) => ({ id, max_quantity })),
      }),
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'No se pudieron guardar las asignaciones.')
  }

  const handleSave = async () => {
    setError('')
    setMessage('')
    const price = Number(formData.price || 0)
    if (!formData.name.trim() || !Number.isFinite(price) || price < 0) {
      setError('Completa nombre y precio válido.')
      return
    }

    setSaving(true)
    try {
      const response = await fetch(editing ? `/api/admin/extras/${editing}` : '/api/admin/extras', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ ...formData, price }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'No se pudo guardar el extra.')

      const extraId = editing || result.id
      if (!extraId) throw new Error('No se pudo identificar el extra guardado.')
      await syncAssignments(extraId)
      await reload()
      setMessage(editing ? 'Extra actualizado.' : 'Extra creado.')
      setShowForm(false)
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el extra.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este extra?')) return
    const response = await fetch(`/api/admin/extras/${id}`, { method: 'DELETE', credentials: 'same-origin' })
    if (!response.ok) {
      const result = await response.json().catch(() => null)
      setError(result?.error || 'No se pudo eliminar el extra.')
      return
    }
    await reload()
    setMessage('Extra eliminado.')
  }

  const assignmentSummary = (extraId: string) =>
    `${categoryLinks.filter((link) => link.extra_id === extraId).length} categorías, ${productLinks.filter((link) => link.extra_id === extraId).length} productos`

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

      {!showForm && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Registrados</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ink)]">{extras.length}</p>
          </div>
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Activos</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-delivered)]">{extras.filter((e) => e.is_active).length}</p>
          </div>
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Precio promedio</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ink)]">
              S/ {extras.length > 0 ? (extras.reduce((sum, e) => sum + Number(e.price || 0), 0) / extras.length).toFixed(2) : '0.00'}
            </p>
          </div>
        </div>
      )}

      {showForm ? (
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
          <h2 className="font-display mb-4 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
            {editing ? 'Editar extra' : 'Nuevo extra'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Nombre</label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Ej. Papa regular" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Precio adicional</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="4.90"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_200px]">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">URL de imagen</label>
              <Input value={formData.image_url} onChange={(e) => setFormData({ ...formData, image_url: e.target.value })} placeholder="https://..." />
            </div>
            <div className="flex items-center gap-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
                {formData.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={formData.image_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="h-5 w-5 text-[var(--muted)]" />
                )}
              </div>
              <p className="text-xs text-[var(--muted)]">Vista previa</p>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <label className="text-sm font-bold text-[var(--ink)]">Descripción</label>
            <Textarea className="min-h-20" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
              <h3 className="mb-1 font-bold text-[var(--ink)]">Asignar por categoría</h3>
              <p className="mb-3 text-xs text-[var(--muted)]">El extra aparecerá en todos los productos activos de la categoría.</p>
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {categories.map((category) => (
                  <label key={category.id} className="grid grid-cols-[1fr_80px] items-center gap-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white px-3 py-2 text-sm">
                    <span className="flex items-center gap-2 font-bold text-[var(--ink)]">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedCategories[category.id])}
                        onChange={() => setSelectedCategories((current) => toggleAssignment(current, category.id))}
                      />
                      {category.name}
                    </span>
                    <Input
                      type="number"
                      min={1}
                      max={99}
                      value={selectedCategories[category.id] || 3}
                      disabled={!selectedCategories[category.id]}
                      onChange={(e) => setSelectedCategories((current) => setAssignmentQuantity(current, category.id, e.target.value))}
                      aria-label={`Cantidad máxima para ${category.name}`}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
              <h3 className="mb-1 font-bold text-[var(--ink)]">Asignar por producto</h3>
              <p className="mb-3 text-xs text-[var(--muted)]">Para excepciones puntuales fuera de la categoría.</p>
              <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
                {categories.map((category) => {
                  const categoryProducts = productsByCategory[category.id] || []
                  if (categoryProducts.length === 0) return null
                  return (
                    <div key={category.id} className="space-y-2">
                      <p className="text-xs font-bold uppercase text-[var(--muted)]">{category.name}</p>
                      {categoryProducts.map((product) => (
                        <label key={product.id} className="grid grid-cols-[1fr_80px] items-center gap-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white px-3 py-2 text-sm">
                          <span className="flex items-center gap-2 font-bold text-[var(--ink)]">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedProducts[product.id])}
                              onChange={() => setSelectedProducts((current) => toggleAssignment(current, product.id))}
                            />
                            {product.name}
                          </span>
                          <Input
                            type="number"
                            min={1}
                            max={99}
                            value={selectedProducts[product.id] || 3}
                            disabled={!selectedProducts[product.id]}
                            onChange={(e) => setSelectedProducts((current) => setAssignmentQuantity(current, product.id, e.target.value))}
                            aria-label={`Cantidad máxima para ${product.name}`}
                          />
                        </label>
                      ))}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <label className="mt-4 flex items-center gap-2 rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 py-2.5 text-sm font-bold text-[var(--ink)]">
            <input type="checkbox" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="h-4 w-4" />
            Extra activo
          </label>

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
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Nuevo extra
        </Button>
      )}

      {!showForm && (
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
          <div className="border-b border-[var(--border-c)] p-4">
            <p className="font-bold text-[var(--ink)]">Extras ({extras.length})</p>
          </div>
          {extras.length === 0 ? (
            <p className="p-10 text-center text-[var(--muted)]">No hay extras registrados.</p>
          ) : (
            <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
              {extras.map((extra) => (
                <div key={extra.id} className="rounded-[var(--radius-v2)] border border-[var(--border-c)] p-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)]">
                      {extra.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={extra.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-[var(--muted)]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[var(--ink)]">{extra.name}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold text-white ${
                            extra.is_active ? 'bg-[var(--status-delivered)]' : 'bg-[var(--muted-2)]'
                          }`}
                        >
                          {extra.is_active ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                      <p className="mt-1 font-bold text-[var(--brand-ink)]">S/ {Number(extra.price).toFixed(2)}</p>
                      <p className="mt-1 text-xs text-[var(--muted)]">{assignmentSummary(extra.id)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2 border-t border-[var(--border-c)] pt-3">
                    <Button size="sm" variant="outline" onClick={() => handleEdit(extra)} className="flex-1">
                      <Edit2 className="h-4 w-4" />
                      Editar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleDelete(extra.id)} className="flex-1">
                      <Trash2 className="h-4 w-4" />
                      Eliminar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
