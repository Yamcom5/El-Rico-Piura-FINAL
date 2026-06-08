'use client'

import { useEffect, useState } from 'react'
import { AdminEmptyState } from '@/components/admin/admin-empty-state'
import { AdminFormActions } from '@/components/admin/admin-form-actions'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminStatusMessage } from '@/components/admin/admin-status-message'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { createClient } from '@/lib/supabase/client'
import { CalendarDays, Edit2, Loader2, Plus, Trash2 } from 'lucide-react'

interface Category {
  id: string
  name: string
}

interface Product {
  id: string
  name: string
}

interface Discount {
  id: string
  name: string
  description?: string | null
  type: 'percentage' | 'fixed_amount'
  value: number
  target_type: 'category' | 'product' | 'global'
  category_id?: string | null
  product_id?: string | null
  starts_at?: string | null
  ends_at?: string | null
  is_active: boolean
}

interface DiscountForm {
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

const emptyForm: DiscountForm = {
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

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [formData, setFormData] = useState<DiscountForm>(emptyForm)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const loadData = async () => {
    try {
      const supabase = createClient()
      const [discountsResult, categoriesResult, productsResult] = await Promise.all([
        supabase.from('discounts').select('*').order('created_at', { ascending: false }),
        supabase.from('categories').select('id, name').order('name'),
        supabase.from('products').select('id, name').order('name'),
      ])

      if (discountsResult.error) throw discountsResult.error
      if (categoriesResult.error) throw categoriesResult.error
      if (productsResult.error) throw productsResult.error

      setDiscounts((discountsResult.data || []) as Discount[])
      setCategories((categoriesResult.data || []) as Category[])
      setProducts((productsResult.data || []) as Product[])
    } catch (error) {
      console.error('Error loading discounts:', error)
      setError('No se pudieron cargar los descuentos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const openNew = () => {
    setEditing(null)
    setFormData({
      ...emptyForm,
      category_id: categories[0]?.id || '',
      product_id: products[0]?.id || '',
    })
    setShowForm(true)
    setError('')
    setMessage('')
  }

  const openEdit = (discount: Discount) => {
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

  const save = async () => {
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
      setError('Selecciona una categoría para aplicar el descuento.')
      return
    }

    if (formData.target_type === 'product' && !formData.product_id) {
      setError('Selecciona un producto para aplicar el descuento.')
      return
    }

    setSaving(true)
    try {
      const body = { ...formData, value }
      const response = await fetch(editing ? `/api/admin/discounts/${editing}` : '/api/admin/discounts', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'No se pudo guardar el descuento.')

      await loadData()
      setShowForm(false)
      setMessage(editing ? 'Descuento actualizado correctamente.' : 'Descuento creado correctamente.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo guardar el descuento.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id: string) => {
    if (!confirm('Eliminar este descuento?')) return

    const response = await fetch(`/api/admin/discounts/${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    })
    if (!response.ok) {
      const result = await response.json().catch(() => null)
      setError(result?.error || 'No se pudo eliminar el descuento.')
      return
    }

    await loadData()
    setMessage('Descuento eliminado correctamente.')
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const activeDiscounts = discounts.filter((discount) => discount.is_active).length
  const scheduledDiscounts = discounts.filter((discount) => {
    if (!discount.starts_at) return false
    return new Date(`${discount.starts_at}T00:00:00`).getTime() > Date.now()
  }).length
  const expiredDiscounts = discounts.filter((discount) => {
    if (!discount.ends_at) return false
    return new Date(`${discount.ends_at}T23:59:59`).getTime() < Date.now()
  }).length
  const getTargetLabel = (discount: Discount) => {
    if (discount.target_type === 'global') return 'Todos los productos'
    if (discount.target_type === 'category') {
      return categories.find((category) => category.id === discount.category_id)?.name || 'Categoría'
    }
    return products.find((product) => product.id === discount.product_id)?.name || 'Producto'
  }
  const getDiscountValue = (discount: Discount) =>
    discount.type === 'percentage'
      ? `${Number(discount.value).toFixed(0)}%`
      : `S/. ${Number(discount.value).toFixed(2)}`
  const getDiscountState = (discount: Discount) => {
    const now = Date.now()
    const startsAt = discount.starts_at ? new Date(`${discount.starts_at}T00:00:00`).getTime() : null
    const endsAt = discount.ends_at ? new Date(`${discount.ends_at}T23:59:59`).getTime() : null

    if (!discount.is_active) return { label: 'Inactivo', className: 'bg-slate-100 text-slate-700' }
    if (startsAt && startsAt > now) return { label: 'Programado', className: 'bg-amber-100 text-amber-800' }
    if (endsAt && endsAt < now) return { label: 'Vencido', className: 'bg-red-100 text-red-800' }
    return { label: 'Activo', className: 'bg-green-100 text-green-800' }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Descuentos"
        description="Promociones con historial, vigencia y alcance configurable."
        action={!showForm && (
          <Button onClick={openNew}>
            <Plus className="mr-2 h-4 w-4" />
            Nuevo descuento
          </Button>
        )}
      />

      <AdminStatusMessage error={error} message={message} />

      {!showForm && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="section-card">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Descuentos registrados</p>
              <p className="mt-1 text-2xl font-bold">{discounts.length}</p>
            </CardContent>
          </Card>
          <Card className="section-card">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Activos</p>
              <p className="mt-1 text-2xl font-bold text-green-700">{activeDiscounts}</p>
            </CardContent>
          </Card>
          <Card className="section-card">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Programados</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{scheduledDiscounts}</p>
            </CardContent>
          </Card>
          <Card className="section-card">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Vencidos</p>
              <p className="mt-1 text-2xl font-bold text-red-700">{expiredDiscounts}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {showForm && (
        <Card className="section-card overflow-hidden">
          <CardHeader className="border-b bg-muted/40">
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>{editing ? 'Editar descuento' : 'Nuevo descuento'}</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Define alcance, valor y vigencia de la promoción.
                </p>
              </div>
              <div className="rounded-full border bg-background px-3 py-1 text-xs font-semibold text-muted-foreground">
                {formData.is_active ? 'Activo' : 'Inactivo'}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 p-5">
            <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-2">
                <label htmlFor="discount-name" className="text-sm font-semibold text-foreground">
                  Nombre del descuento
                </label>
                <Input
                  id="discount-name"
                  placeholder="Ej. Promo ceviches de verano"
                  value={formData.name}
                  onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="discount-value" className="text-sm font-semibold text-foreground">
                  Valor del descuento
                </label>
                <Input
                  id="discount-value"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={formData.type === 'percentage' ? '15' : '5.00'}
                  value={formData.value}
                  onChange={(event) => setFormData({ ...formData, value: event.target.value })}
                />
              </div>
            </section>

            <section className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="discount-type" className="text-sm font-semibold text-foreground">
                  Tipo de descuento
                </label>
                <select
                  id="discount-type"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none transition focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  value={formData.type}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      type: event.target.value === 'fixed_amount' ? 'fixed_amount' : 'percentage',
                    })
                  }
                >
                  <option value="percentage">Porcentaje</option>
                  <option value="fixed_amount">Monto fijo</option>
                </select>
              </div>
              <div className="space-y-2">
                <label htmlFor="discount-target-type" className="text-sm font-semibold text-foreground">
                  Aplicar descuento a
                </label>
                <select
                  id="discount-target-type"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none transition focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  value={formData.target_type}
                  onChange={(event) => {
                    const value = event.target.value
                    setFormData({
                      ...formData,
                      target_type:
                        value === 'product' ? 'product' : value === 'global' ? 'global' : 'category',
                    })
                  }}
                >
                  <option value="category">Categoría</option>
                  <option value="product">Producto</option>
                  <option value="global">Todos los productos</option>
                </select>
              </div>
            </section>

            {formData.target_type !== 'global' && (
              <section className="space-y-2">
                <label htmlFor="discount-target" className="text-sm font-semibold text-foreground">
                  {formData.target_type === 'category' ? 'Categoría afectada' : 'Producto afectado'}
                </label>
                {formData.target_type === 'category' ? (
                  <select
                    id="discount-target"
                    className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none transition focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    value={formData.category_id}
                    onChange={(event) => setFormData({ ...formData, category_id: event.target.value })}
                  >
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                ) : (
                  <select
                    id="discount-target"
                    className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none transition focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    value={formData.product_id}
                    onChange={(event) => setFormData({ ...formData, product_id: event.target.value })}
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>{product.name}</option>
                    ))}
                  </select>
                )}
              </section>
            )}

            <section className="rounded-xl border bg-muted/20 p-4 shadow-xs">
              <div className="mb-3 flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Vigencia del descuento</h3>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="discount-starts-at" className="text-sm font-semibold text-foreground">
                    Fecha de inicio
                  </label>
                  <Input
                    id="discount-starts-at"
                    type="date"
                    value={formData.starts_at}
                    onChange={(event) => setFormData({ ...formData, starts_at: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="discount-ends-at" className="text-sm font-semibold text-foreground">
                    Fecha de fin
                  </label>
                  <Input
                    id="discount-ends-at"
                    type="date"
                    value={formData.ends_at}
                    onChange={(event) => setFormData({ ...formData, ends_at: event.target.value })}
                  />
                </div>
              </div>
            </section>

            <div className="space-y-2">
              <label htmlFor="discount-description" className="text-sm font-semibold text-foreground">
                Descripción interna
              </label>
              <Textarea
                id="discount-description"
                className="min-h-24"
                placeholder="Motivo o condiciones de la promoción"
                value={formData.description}
                onChange={(event) => setFormData({ ...formData, description: event.target.value })}
              />
            </div>

            <section className="rounded-xl border bg-background/80 p-4 shadow-xs">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Resumen de aplicación</p>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-muted-foreground">Descuento</p>
                  <p className="font-semibold text-foreground">
                    {formData.value || '0'}{formData.type === 'percentage' ? '%' : ' soles'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Alcance</p>
                  <p className="font-semibold text-foreground">
                    {formData.target_type === 'global'
                      ? 'Todos los productos'
                      : formData.target_type === 'category'
                        ? categories.find((category) => category.id === formData.category_id)?.name || 'Sin categoría'
                        : products.find((product) => product.id === formData.product_id)?.name || 'Sin producto'}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Vigencia</p>
                  <p className="font-semibold text-foreground">
                    {formData.starts_at || 'Sin inicio'} - {formData.ends_at || 'Sin fin'}
                  </p>
                </div>
              </div>
            </section>

            <label className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(event) => setFormData({ ...formData, is_active: event.target.checked })}
              />
              Descuento activo
            </label>

            <AdminFormActions saving={saving} onSave={save} onCancel={() => setShowForm(false)} />
          </CardContent>
        </Card>
      )}

      {!showForm && (
        <Card className="section-card overflow-hidden">
          <CardHeader className="border-b bg-muted/30">
            <CardTitle className="text-lg">Descuentos ({discounts.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {discounts.length === 0 ? (
              <AdminEmptyState title="No hay descuentos registrados" />
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {discounts.map((discount) => {
                  const state = getDiscountState(discount)

                  return (
                  <div key={discount.id} className="rounded-xl border bg-background/80 p-4 shadow-xs transition hover:border-primary/30 hover:shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-foreground">{discount.name}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${state.className}`}
                          >
                            {state.label}
                          </span>
                        </div>
                        <p className="mt-2 text-2xl font-black text-primary">
                          {getDiscountValue(discount)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="icon" variant="outline" onClick={() => openEdit(discount)} aria-label={`Editar ${discount.name}`}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="outline" onClick={() => remove(discount.id)} aria-label={`Eliminar ${discount.name}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 border-t pt-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase text-muted-foreground">Alcance</p>
                        <p className="font-medium text-foreground">{getTargetLabel(discount)}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase text-muted-foreground">Vigencia</p>
                        <p className="font-medium text-foreground">
                          {discount.starts_at || 'Sin inicio'} - {discount.ends_at || 'Sin fin'}
                        </p>
                      </div>
                    </div>
                  </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
