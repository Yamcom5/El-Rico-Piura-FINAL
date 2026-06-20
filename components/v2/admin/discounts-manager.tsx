'use client'

import { useState } from 'react'
import { CalendarDays, Edit2, Loader2, Plus, Trash2 } from 'lucide-react'
import type { AdminDiscountV2 } from '@/lib/v2/admin'
import { Button } from '@/components/v2/ui/button'
import { Input } from '@/components/v2/ui/input'
import { Textarea } from '@/components/v2/ui/textarea'

type LiteRef = { id: string; name: string }

type FormState = {
  name: string
  description: string
  type: 'percentage' | 'fixed_amount'
  value: string
  target_type: 'category' | 'product' | 'global'
  category_id: string
  product_id: string
  starts_at: string
  ends_at: string
  is_active: boolean
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  type: 'percentage',
  value: '',
  target_type: 'category',
  category_id: '',
  product_id: '',
  starts_at: '',
  ends_at: '',
  is_active: true,
}

function discountState(discount: AdminDiscountV2) {
  const now = Date.now()
  const startsAt = discount.starts_at ? new Date(`${discount.starts_at}T00:00:00`).getTime() : null
  const endsAt = discount.ends_at ? new Date(`${discount.ends_at}T23:59:59`).getTime() : null

  if (!discount.is_active) return { label: 'Inactivo', color: 'var(--muted-2)' }
  if (startsAt && startsAt > now) return { label: 'Programado', color: 'var(--status-pending)' }
  if (endsAt && endsAt < now) return { label: 'Vencido', color: 'var(--status-cancelled)' }
  return { label: 'Activo', color: 'var(--status-delivered)' }
}

export function DiscountsManager({
  initialDiscounts,
  initialCategories,
  initialProducts,
}: {
  initialDiscounts: AdminDiscountV2[]
  initialCategories: LiteRef[]
  initialProducts: LiteRef[]
}) {
  const [discounts, setDiscounts] = useState(initialDiscounts)
  const [categories, setCategories] = useState(initialCategories)
  const [products, setProducts] = useState(initialProducts)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [formData, setFormData] = useState<FormState>(EMPTY_FORM)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const reload = async () => {
    const response = await fetch('/api/admin/discounts', { credentials: 'same-origin' })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'No se pudieron recargar los descuentos.')
    setDiscounts(data.discounts)
    setCategories(data.categories)
    setProducts(data.products)
  }

  const openNew = () => {
    setEditing(null)
    setFormData({ ...EMPTY_FORM, category_id: categories[0]?.id || '', product_id: products[0]?.id || '' })
    setShowForm(true)
    setError('')
    setMessage('')
  }

  const openEdit = (discount: AdminDiscountV2) => {
    setEditing(discount.id)
    setFormData({
      name: discount.name,
      description: discount.description || '',
      type: discount.type,
      value: String(discount.value),
      target_type: discount.target_type,
      category_id: discount.category_id || categories[0]?.id || '',
      product_id: discount.product_id || products[0]?.id || '',
      starts_at: discount.starts_at || '',
      ends_at: discount.ends_at || '',
      is_active: discount.is_active,
    })
    setShowForm(true)
    setError('')
    setMessage('')
  }

  const handleSave = async () => {
    setError('')
    setMessage('')
    const value = Number(formData.value)

    if (!formData.name.trim() || !Number.isFinite(value) || value <= 0) {
      setError('Completa nombre y valor válido.')
      return
    }
    if (formData.type === 'percentage' && value > 100) {
      setError('El porcentaje no puede superar 100.')
      return
    }
    if (formData.starts_at && formData.ends_at && formData.starts_at > formData.ends_at) {
      setError('La fecha de inicio no puede ser posterior a la fecha de fin.')
      return
    }
    if (formData.target_type === 'category' && !formData.category_id) {
      setError('Selecciona una categoría.')
      return
    }
    if (formData.target_type === 'product' && !formData.product_id) {
      setError('Selecciona un producto.')
      return
    }

    setSaving(true)
    try {
      const response = await fetch(editing ? `/api/admin/discounts/${editing}` : '/api/admin/discounts', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ ...formData, value }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'No se pudo guardar el descuento.')

      await reload()
      setShowForm(false)
      setMessage(editing ? 'Descuento actualizado.' : 'Descuento creado.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el descuento.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este descuento?')) return
    const response = await fetch(`/api/admin/discounts/${id}`, { method: 'DELETE', credentials: 'same-origin' })
    if (!response.ok) {
      const result = await response.json().catch(() => null)
      setError(result?.error || 'No se pudo eliminar el descuento.')
      return
    }
    await reload()
    setMessage('Descuento eliminado.')
  }

  const targetLabel = (discount: AdminDiscountV2) => {
    if (discount.target_type === 'global') return 'Todos los productos'
    if (discount.target_type === 'category') return categories.find((c) => c.id === discount.category_id)?.name || 'Categoría'
    return products.find((p) => p.id === discount.product_id)?.name || 'Producto'
  }
  const valueLabel = (discount: AdminDiscountV2) =>
    discount.type === 'percentage' ? `${Number(discount.value).toFixed(0)}%` : `S/ ${Number(discount.value).toFixed(2)}`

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
        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Registrados</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ink)]">{discounts.length}</p>
          </div>
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Activos</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-delivered)]">
              {discounts.filter((d) => discountState(d).label === 'Activo').length}
            </p>
          </div>
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Programados</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-pending)]">
              {discounts.filter((d) => discountState(d).label === 'Programado').length}
            </p>
          </div>
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Vencidos</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-cancelled)]">
              {discounts.filter((d) => discountState(d).label === 'Vencido').length}
            </p>
          </div>
        </div>
      )}

      {showForm ? (
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
          <h2 className="font-display mb-4 text-sm font-bold uppercase tracking-wide text-[var(--ink)]">
            {editing ? 'Editar descuento' : 'Nuevo descuento'}
          </h2>

          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Nombre</label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Ej. Promo verano" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Valor</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                placeholder={formData.type === 'percentage' ? '15' : '5.00'}
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Tipo</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value === 'fixed_amount' ? 'fixed_amount' : 'percentage' })}
                className="h-11 w-full rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 text-sm font-bold text-[var(--ink)]"
              >
                <option value="percentage">Porcentaje</option>
                <option value="fixed_amount">Monto fijo</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Aplicar a</label>
              <select
                value={formData.target_type}
                onChange={(e) => {
                  const value = e.target.value
                  setFormData({ ...formData, target_type: value === 'product' ? 'product' : value === 'global' ? 'global' : 'category' })
                }}
                className="h-11 w-full rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 text-sm font-bold text-[var(--ink)]"
              >
                <option value="category">Categoría</option>
                <option value="product">Producto</option>
                <option value="global">Todos los productos</option>
              </select>
            </div>
          </div>

          {formData.target_type !== 'global' && (
            <div className="mt-4 space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">
                {formData.target_type === 'category' ? 'Categoría afectada' : 'Producto afectado'}
              </label>
              {formData.target_type === 'category' ? (
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  className="h-11 w-full rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 text-sm font-bold text-[var(--ink)]"
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={formData.product_id}
                  onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                  className="h-11 w-full rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 text-sm font-bold text-[var(--ink)]"
                >
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div className="mt-4 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
            <div className="mb-3 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[var(--brand)]" />
              <h3 className="text-sm font-bold text-[var(--ink)]">Vigencia</h3>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-[var(--ink)]">Fecha de inicio</label>
                <Input type="date" value={formData.starts_at} onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-[var(--ink)]">Fecha de fin</label>
                <Input type="date" value={formData.ends_at} onChange={(e) => setFormData({ ...formData, ends_at: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <label className="text-sm font-bold text-[var(--ink)]">Descripción interna</label>
            <Textarea className="min-h-20" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
          </div>

          <label className="mt-4 flex items-center gap-2 rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 py-2.5 text-sm font-bold text-[var(--ink)]">
            <input type="checkbox" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="h-4 w-4" />
            Descuento activo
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
          Nuevo descuento
        </Button>
      )}

      {!showForm && (
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
          <div className="border-b border-[var(--border-c)] p-4">
            <p className="font-bold text-[var(--ink)]">Descuentos ({discounts.length})</p>
          </div>
          {discounts.length === 0 ? (
            <p className="p-10 text-center text-[var(--muted)]">No hay descuentos registrados.</p>
          ) : (
            <div className="grid gap-3 p-4 lg:grid-cols-2">
              {discounts.map((discount) => {
                const state = discountState(discount)
                return (
                  <div key={discount.id} className="rounded-[var(--radius-v2)] border border-[var(--border-c)] p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-[var(--ink)]">{discount.name}</p>
                          <span
                            className="rounded-full px-2 py-0.5 text-xs font-bold text-white"
                            style={{ backgroundColor: state.color }}
                          >
                            {state.label}
                          </span>
                        </div>
                        <p className="mt-2 text-2xl font-bold text-[var(--brand-ink)]">{valueLabel(discount)}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(discount)} aria-label={`Editar ${discount.name}`}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleDelete(discount.id)} aria-label={`Eliminar ${discount.name}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 border-t border-[var(--border-c)] pt-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold uppercase text-[var(--muted)]">Alcance</p>
                        <p className="font-bold text-[var(--ink)]">{targetLabel(discount)}</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase text-[var(--muted)]">Vigencia</p>
                        <p className="font-bold text-[var(--ink)]">
                          {discount.starts_at || 'Sin inicio'} – {discount.ends_at || 'Sin fin'}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
