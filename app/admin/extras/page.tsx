'use client'

import { useEffect, useMemo, useState } from 'react'
import { AdminEmptyState } from '@/components/admin/admin-empty-state'
import { AdminFormActions } from '@/components/admin/admin-form-actions'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminStatusBadge } from '@/components/admin/admin-status-badge'
import { AdminStatusMessage } from '@/components/admin/admin-status-message'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { createClient } from '@/lib/supabase/client'
import { Edit2, ImageIcon, Layers3, Loader2, PackagePlus, Plus, Trash2 } from 'lucide-react'

interface Extra {
  id: string
  name: string
  description?: string | null
  price: number
  image_url?: string | null
  is_active: boolean
}

interface Category {
  id: string
  name: string
}

interface Product {
  id: string
  name: string
  category_id: string
}

interface CategoryExtraLink {
  category_id: string
  extra_id: string
  max_quantity: number
}

interface ProductExtraLink {
  product_id: string
  extra_id: string
  max_quantity: number
}

type QuantityMap = Record<string, number>

const emptyForm = {
  name: '',
  description: '',
  price: '',
  image_url: '',
  is_active: true,
}

export default function ExtrasPage() {
  const [extras, setExtras] = useState<Extra[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [categoryLinks, setCategoryLinks] = useState<CategoryExtraLink[]>([])
  const [productLinks, setProductLinks] = useState<ProductExtraLink[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [selectedCategories, setSelectedCategories] = useState<QuantityMap>({})
  const [selectedProducts, setSelectedProducts] = useState<QuantityMap>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const loadData = async () => {
    try {
      const supabase = createClient()
      const [extrasResult, categoriesResult, productsResult, categoryLinksResult, productLinksResult] =
        await Promise.all([
          supabase.from('extras').select('*').order('order_index'),
          supabase.from('categories').select('id, name').order('order_index'),
          supabase.from('products').select('id, name, category_id').order('name'),
          supabase.from('category_extras').select('category_id, extra_id, max_quantity'),
          supabase.from('product_extras').select('product_id, extra_id, max_quantity'),
        ])

      if (extrasResult.error) throw extrasResult.error
      if (categoriesResult.error) throw categoriesResult.error
      if (productsResult.error) throw productsResult.error
      if (categoryLinksResult.error) throw categoryLinksResult.error
      if (productLinksResult.error) throw productLinksResult.error

      setExtras((extrasResult.data || []) as Extra[])
      setCategories((categoriesResult.data || []) as Category[])
      setProducts((productsResult.data || []) as Product[])
      setCategoryLinks((categoryLinksResult.data || []) as CategoryExtraLink[])
      setProductLinks((productLinksResult.data || []) as ProductExtraLink[])
    } catch (error) {
      console.error('Error loading extras:', error)
      setError('No se pudieron cargar los extras.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const productsByCategory = useMemo(() => {
    return products.reduce<Record<string, Product[]>>((groups, product) => {
      groups[product.category_id] = groups[product.category_id] || []
      groups[product.category_id].push(product)
      return groups
    }, {})
  }, [products])

  const resetForm = () => {
    setEditing(null)
    setFormData(emptyForm)
    setSelectedCategories({})
    setSelectedProducts({})
    setError('')
    setMessage('')
  }

  const openNew = () => {
    resetForm()
    setShowForm(true)
  }

  const handleEdit = (extra: Extra) => {
    setEditing(extra.id)
    setFormData({
      name: extra.name,
      description: extra.description || '',
      price: String(extra.price),
      image_url: extra.image_url || '',
      is_active: extra.is_active,
    })
    setSelectedCategories(
      Object.fromEntries(
        categoryLinks
          .filter((link) => link.extra_id === extra.id)
          .map((link) => [link.category_id, link.max_quantity || 3]),
      ),
    )
    setSelectedProducts(
      Object.fromEntries(
        productLinks
          .filter((link) => link.extra_id === extra.id)
          .map((link) => [link.product_id, link.max_quantity || 3]),
      ),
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
        categories: Object.entries(selectedCategories).map(([id, max_quantity]) => ({
          id,
          max_quantity,
        })),
        products: Object.entries(selectedProducts).map(([id, max_quantity]) => ({
          id,
          max_quantity,
        })),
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
      await loadData()
      setMessage(editing ? 'Extra actualizado correctamente.' : 'Extra creado correctamente.')
      setShowForm(false)
      resetForm()
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo guardar el extra.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Eliminar este extra?')) return

    const response = await fetch(`/api/admin/extras/${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    })
    if (!response.ok) {
      const result = await response.json().catch(() => null)
      setError(result?.error || 'No se pudo eliminar el extra.')
      return
    }
    await loadData()
    setMessage('Extra eliminado correctamente.')
  }

  const getAssignmentSummary = (extraId: string) => {
    const categoryCount = categoryLinks.filter((link) => link.extra_id === extraId).length
    const productCount = productLinks.filter((link) => link.extra_id === extraId).length
    return `${categoryCount} categorías, ${productCount} productos`
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const activeExtras = extras.filter((extra) => extra.is_active).length
  const averageExtraPrice =
    extras.length > 0
      ? extras.reduce((sum, extra) => sum + Number(extra.price || 0), 0) / extras.length
      : 0

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Extras"
        description="Consumibles asignables por categoría, por producto o por ambos."
        action={!showForm && (
          <Button onClick={openNew}>
            <Plus className="mr-2 h-4 w-4" />
            Nuevo extra
          </Button>
        )}
      />

      <AdminStatusMessage error={error} message={message} />

      {!showForm && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="section-card">
            <CardContent className="flex items-center gap-3 p-5">
              <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <PackagePlus className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Extras registrados</p>
                <p className="text-2xl font-bold">{extras.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="section-card">
            <CardContent className="flex items-center gap-3 p-5">
              <div className="rounded-lg bg-green-100 p-2 text-green-700">
                <PackagePlus className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Extras activos</p>
                <p className="text-2xl font-bold">{activeExtras}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="section-card">
            <CardContent className="flex items-center gap-3 p-5">
              <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
                <PackagePlus className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Precio promedio</p>
                <p className="text-2xl font-bold">S/. {averageExtraPrice.toFixed(2)}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {showForm && (
        <Card className="section-card overflow-hidden">
          <CardHeader className="border-b bg-muted/40">
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>{editing ? 'Editar extra' : 'Nuevo extra'}</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Asigna el extra a categorías completas o a productos específicos.
                </p>
              </div>
              <div className="rounded-full border bg-background px-3 py-1 text-xs font-semibold text-muted-foreground">
                {formData.is_active ? 'Activo' : 'Inactivo'}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 p-5">
            <section className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="extra-name" className="text-sm font-semibold text-foreground">
                  Nombre del extra
                </label>
                <Input
                  id="extra-name"
                  placeholder="Ej. Papa regular"
                  value={formData.name}
                  onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="extra-price" className="text-sm font-semibold text-foreground">
                  Precio adicional
                </label>
                <Input
                  id="extra-price"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="4.90"
                  value={formData.price}
                  onChange={(event) => setFormData({ ...formData, price: event.target.value })}
                />
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-[1fr_220px]">
              <div className="space-y-2">
                <label htmlFor="extra-image" className="text-sm font-semibold text-foreground">
                  URL de imagen
                </label>
                <Input
                  id="extra-image"
                  placeholder="https://..."
                  value={formData.image_url}
                  onChange={(event) => setFormData({ ...formData, image_url: event.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Se muestra como miniatura en el selector de extras del cliente.
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-xl border bg-muted/20 p-3 shadow-xs">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background">
                  {formData.image_url ? (
                    <img src={formData.image_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold">Vista previa</p>
                  <p className="text-xs text-muted-foreground">Miniatura del panel cliente.</p>
                </div>
              </div>
            </section>

            <div className="space-y-2">
              <label htmlFor="extra-description" className="text-sm font-semibold text-foreground">
                Descripción
              </label>
              <Textarea
                id="extra-description"
                className="min-h-24"
                placeholder="Detalle breve del extra"
                value={formData.description}
                onChange={(event) => setFormData({ ...formData, description: event.target.value })}
              />
            </div>

            <section className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border bg-muted/20 p-4 shadow-xs">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-foreground">Asignar por categoría</h3>
                    <p className="text-xs text-muted-foreground">
                      El extra aparecerá en todos los productos activos de la categoría.
                    </p>
                  </div>
                  <Layers3 className="h-5 w-5 text-primary" />
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {categories.map((category) => (
                    <label key={category.id} className="grid grid-cols-[1fr_84px] items-center gap-3 rounded-xl border bg-background/80 px-3 py-2 text-sm shadow-xs transition hover:border-primary/30">
                      <span className="flex items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedCategories[category.id])}
                          onChange={() => setSelectedCategories((current) => toggleAssignment(current, category.id))}
                        />
                        {category.name}
                      </span>
                      <Input
                        type="number"
                        min="1"
                        max="99"
                        value={selectedCategories[category.id] || 3}
                        disabled={!selectedCategories[category.id]}
                        onChange={(event) =>
                          setSelectedCategories((current) =>
                            setAssignmentQuantity(current, category.id, event.target.value),
                          )
                        }
                        aria-label={`Cantidad máxima para ${category.name}`}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border bg-muted/20 p-4 shadow-xs">
                <div className="mb-3">
                  <h3 className="font-semibold text-foreground">Asignar por producto</h3>
                  <p className="text-xs text-muted-foreground">
                    Úsalo para productos que necesiten una excepción o un extra propio.
                  </p>
                </div>
                <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                  {categories.map((category) => {
                    const categoryProducts = productsByCategory[category.id] || []
                    if (categoryProducts.length === 0) return null

                    return (
                      <div key={category.id} className="space-y-2">
                        <p className="text-xs font-bold uppercase text-muted-foreground">{category.name}</p>
                        {categoryProducts.map((product) => (
                          <label key={product.id} className="grid grid-cols-[1fr_84px] items-center gap-3 rounded-xl border bg-background/80 px-3 py-2 text-sm shadow-xs transition hover:border-primary/30">
                            <span className="flex items-center gap-2 font-medium">
                              <input
                                type="checkbox"
                                checked={Boolean(selectedProducts[product.id])}
                                onChange={() => setSelectedProducts((current) => toggleAssignment(current, product.id))}
                              />
                              {product.name}
                            </span>
                            <Input
                              type="number"
                              min="1"
                              max="99"
                              value={selectedProducts[product.id] || 3}
                              disabled={!selectedProducts[product.id]}
                              onChange={(event) =>
                                setSelectedProducts((current) =>
                                  setAssignmentQuantity(current, product.id, event.target.value),
                                )
                              }
                              aria-label={`Cantidad máxima para ${product.name}`}
                            />
                          </label>
                        ))}
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>

            <label className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(event) => setFormData({ ...formData, is_active: event.target.checked })}
              />
              Extra activo
            </label>

            <AdminFormActions saving={saving} onSave={handleSave} onCancel={() => setShowForm(false)} />
          </CardContent>
        </Card>
      )}

      {!showForm && (
        <Card className="section-card overflow-hidden">
          <CardHeader className="border-b bg-muted/30">
            <CardTitle className="text-lg">Extras ({extras.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {extras.length === 0 ? (
              <AdminEmptyState title="No hay extras registrados" />
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {extras.map((extra) => (
                  <div key={extra.id} className="rounded-xl border bg-background/80 p-3 shadow-xs transition hover:border-primary/30 hover:shadow-sm">
                    <div className="flex items-start gap-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                        {extra.image_url ? (
                          <img src={extra.image_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <ImageIcon className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">{extra.name}</p>
                          <AdminStatusBadge active={extra.is_active} />
                        </div>
                        <p className="mt-1 text-lg font-bold text-primary">
                          S/. {Number(extra.price).toFixed(2)}
                        </p>
                        <p className="mt-1 text-xs font-medium text-muted-foreground">
                          {getAssignmentSummary(extra.id)}
                        </p>
                        {extra.description && (
                          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                            {extra.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2 border-t pt-3">
                      <Button size="sm" variant="outline" onClick={() => handleEdit(extra)} className="flex-1">
                        <Edit2 className="mr-2 h-4 w-4" />
                        Editar
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDelete(extra.id)} className="flex-1">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Eliminar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
