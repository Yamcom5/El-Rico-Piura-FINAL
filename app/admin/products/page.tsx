'use client'

import { useEffect, useMemo, useState } from 'react'
import { AdminDataTable } from '@/components/admin/admin-data-table'
import { AdminEmptyState } from '@/components/admin/admin-empty-state'
import { AdminFilters } from '@/components/admin/admin-filters'
import { AdminPagination } from '@/components/admin/admin-pagination'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  getAdminProductsData,
  type AdminCategory,
  type AdminProduct,
} from '@/lib/admin-data'
import { createClient } from '@/lib/supabase/client'
import { Edit2, Loader2, Plus, Search, Trash2 } from 'lucide-react'

const PAGE_SIZE = 8

const PRODUCT_COLUMNS = [
  { key: 'name', label: 'Nombre' },
  { key: 'price', label: 'Precio' },
  { key: 'category', label: 'Categoría' },
  { key: 'status', label: 'Estado' },
  { key: 'actions', label: 'Acciones', align: 'right' as const },
]

interface AdminExtra {
  id: string
  name: string
  price: number
}

interface ProductExtraLink {
  product_id: string
  extra_id: string
  max_quantity: number
}

export default function ProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [extras, setExtras] = useState<AdminExtra[]>([])
  const [productExtras, setProductExtras] = useState<ProductExtraLink[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    category_id: '',
    description: '',
    image_url: '',
    is_available: true,
    extra_ids: [] as string[],
    extra_quantities: {} as Record<string, number>,
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [formMessage, setFormMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [searchTerm, categoryFilter, availabilityFilter])

  const loadData = async () => {
    try {
      const supabase = createClient()
      const adminData = await getAdminProductsData(supabase)
      const [extrasResult, productExtrasResult] = await Promise.all([
        supabase.from('extras').select('id, name, price').eq('is_active', true).order('order_index'),
        supabase.from('product_extras').select('product_id, extra_id, max_quantity'),
      ])

      if (extrasResult.error) throw extrasResult.error
      if (productExtrasResult.error) throw productExtrasResult.error

      setProducts(adminData.products)
      setCategories(adminData.categories)
      setExtras((extrasResult.data || []) as AdminExtra[])
      setProductExtras((productExtrasResult.data || []) as ProductExtraLink[])

      if (adminData.categories.length > 0) {
        setFormData((prev) => ({
          ...prev,
          category_id: prev.category_id || adminData.categories[0].id,
        }))
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddNew = () => {
    setEditing(null)
    setFormData({
      name: '',
      price: '',
      category_id: categories[0]?.id || '',
      description: '',
      image_url: '',
      is_available: true,
      extra_ids: [],
      extra_quantities: {},
    })
    setFormError('')
    setFormMessage('')
    setShowForm(true)
  }

  const handleEdit = (product: AdminProduct) => {
    setEditing(product.id)
    const linkedExtras = productExtras.filter((item) => item.product_id === product.id)
    setFormData({
      name: product.name,
      price: product.price.toString(),
      category_id: product.category_id,
      description: product.description || '',
      image_url: product.image_url || '',
      is_available: product.is_available,
      extra_ids: linkedExtras.map((item) => item.extra_id),
      extra_quantities: Object.fromEntries(
        linkedExtras.map((item) => [item.extra_id, item.max_quantity || 3]),
      ),
    })
    setFormError('')
    setFormMessage('')
    setShowForm(true)
  }

  const handleSave = async () => {
    setFormError('')
    setFormMessage('')

    if (!formData.name || !formData.price || !formData.category_id) {
      setFormError('Por favor completa nombre, precio y categoría.')
      return
    }

    const price = Number(formData.price)
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Ingresa un precio válido.')
      return
    }

    if (formData.image_url && !/^https?:\/\/.+/i.test(formData.image_url.trim())) {
      setFormError('La imagen debe ser una URL pública que empiece con http o https.')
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

      if (!response.ok) {
        throw new Error(result.error || 'Error al guardar el producto')
      }

      const productId = editing || result.id
      await loadData()
      if (productId) {
        const selectedExtras = new Set(formData.extra_ids)
        const currentExtras = productExtras.filter((item) => item.product_id === productId)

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
          ...currentExtras
            .filter((item) => !selectedExtras.has(item.extra_id))
            .map((item) =>
              fetch(`/api/admin/product-extras?productId=${productId}&extraId=${item.extra_id}`, {
                method: 'DELETE',
                credentials: 'same-origin',
              }),
            ),
        ])
        await loadData()
      }
      setFormMessage(editing ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.')
      setShowForm(false)
    } catch (error) {
      console.error('Error saving product:', error)
      setFormError(error instanceof Error ? error.message : 'Error al guardar el producto.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este producto?')) return

    try {
      setFormError('')
      setFormMessage('')
      const response = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Error al eliminar el producto')
      }
      await loadData()
      setFormMessage('Producto eliminado correctamente.')
    } catch (error) {
      console.error('Error deleting product:', error)
      setFormError(error instanceof Error ? error.message : 'Error al eliminar el producto.')
    }
  }

  const filteredProducts = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()

    return products.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        (product.description || '').toLowerCase().includes(normalizedSearch)
      const matchesCategory = categoryFilter === 'all' || product.category_id === categoryFilter
      const matchesAvailability =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'available' && product.is_available) ||
        (availabilityFilter === 'unavailable' && !product.is_available)

      return matchesSearch && matchesCategory && matchesAvailability
    })
  }, [products, searchTerm, categoryFilter, availabilityFilter])

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const visibleProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Productos</h1>
          <p className="mt-1 text-muted-foreground">Gestión de productos del menú</p>
        </div>
        {!showForm && (
          <Button onClick={handleAddNew} className="bg-primary hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Producto
          </Button>
        )}
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editing ? 'Editar Producto' : 'Nuevo Producto'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {formError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="product-name" className="text-sm font-medium text-foreground">
                  Nombre *
                </label>
                <Input
                  id="product-name"
                  value={formData.name}
                  onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                  placeholder="Nombre del producto"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="product-price" className="text-sm font-medium text-foreground">
                  Precio *
                </label>
                <Input
                  id="product-price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(event) => setFormData({ ...formData, price: event.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="product-category" className="text-sm font-medium text-foreground">
                  Categoría *
                </label>
                <select
                  id="product-category"
                  value={formData.category_id}
                  onChange={(event) =>
                    setFormData({ ...formData, category_id: event.target.value })
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2 text-foreground"
                >
                  <option value="">Selecciona una categoría</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end space-y-2">
                <label htmlFor="product-is-available" className="flex cursor-pointer items-center gap-2">
                  <input
                    id="product-is-available"
                    type="checkbox"
                    checked={formData.is_available}
                    onChange={(event) =>
                      setFormData({ ...formData, is_available: event.target.checked })
                    }
                    className="rounded"
                  />
                  <span className="text-sm font-medium text-foreground">Disponible</span>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="product-image-url" className="text-sm font-medium text-foreground">
                URL de imagen
              </label>
              <Input
                id="product-image-url"
                type="url"
                value={formData.image_url}
                onChange={(event) => setFormData({ ...formData, image_url: event.target.value })}
                placeholder="https://..."
              />
              <p className="text-xs text-muted-foreground">
                Usa una URL pública para mostrar la imagen en el catálogo.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="product-description" className="text-sm font-medium text-foreground">
                Descripción
              </label>
              <textarea
                id="product-description"
                value={formData.description}
                onChange={(event) =>
                  setFormData({ ...formData, description: event.target.value })
                }
                placeholder="Descripción del producto"
                className="min-h-24 w-full rounded-lg border bg-background px-3 py-2 text-foreground"
              />
            </div>

            <div className="rounded-xl border bg-muted/30 p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">Extras disponibles</h3>
              {extras.length === 0 ? (
                <p className="text-sm text-muted-foreground">Primero registra extras en el modulo Extras.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {extras.map((extra) => {
                    const checked = formData.extra_ids.includes(extra.id)

                    return (
                      <div
                        key={extra.id}
                        className="rounded-lg border bg-background px-3 py-3 text-sm"
                      >
                        <label className="flex items-center justify-between gap-3">
                          <span>
                            <span className="font-medium">{extra.name}</span>
                            <span className="ml-2 text-muted-foreground">
                              S/. {Number(extra.price).toFixed(2)}
                            </span>
                          </span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) =>
                              setFormData({
                                ...formData,
                                extra_ids: event.target.checked
                                  ? [...formData.extra_ids, extra.id]
                                  : formData.extra_ids.filter((id) => id !== extra.id),
                                extra_quantities: event.target.checked
                                  ? { ...formData.extra_quantities, [extra.id]: formData.extra_quantities[extra.id] || 3 }
                                  : Object.fromEntries(
                                      Object.entries(formData.extra_quantities).filter(([id]) => id !== extra.id),
                                    ),
                              })
                            }
                          />
                        </label>
                        {checked && (
                          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_120px] sm:items-center">
                            <p className="text-xs text-muted-foreground">
                              Cantidad maxima seleccionable por pedido.
                            </p>
                            <Input
                              type="number"
                              min="1"
                              max="99"
                              value={formData.extra_quantities[extra.id] || 3}
                              onChange={(event) =>
                                setFormData({
                                  ...formData,
                                  extra_quantities: {
                                    ...formData.extra_quantities,
                                    [extra.id]: Math.max(1, Math.min(99, Number(event.target.value || 1))),
                                  },
                                })
                              }
                              aria-label={`Cantidad maxima de ${extra.name}`}
                            />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-primary hover:bg-primary/90"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  'Guardar'
                )}
              </Button>
              <Button
                onClick={() => setShowForm(false)}
                variant="outline"
                className="flex-1"
                disabled={saving}
              >
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!showForm && (
        <>
          <AdminFilters columns="lg:grid-cols-[1fr_220px_180px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Buscar producto"
                className="pl-9"
                aria-label="Buscar productos"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              aria-label="Filtrar por categoría"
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
              onChange={(event) => setAvailabilityFilter(event.target.value)}
              className="rounded-lg border bg-background px-3 py-2 text-sm text-foreground"
              aria-label="Filtrar por disponibilidad"
            >
              <option value="all">Todos los estados</option>
              <option value="available">Disponibles</option>
              <option value="unavailable">No disponibles</option>
            </select>
          </AdminFilters>

          <Card>
            <CardHeader>
              <CardTitle>
                Lista de Productos ({filteredProducts.length} de {products.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(formError || formMessage) && (
                <div
                  className={`mb-4 rounded-lg border px-3 py-2 text-sm ${
                    formError
                      ? 'border-destructive/30 bg-destructive/10 text-destructive'
                      : 'border-green-200 bg-green-50 text-green-800'
                  }`}
                >
                  {formError || formMessage}
                </div>
              )}
              <AdminDataTable
                columns={PRODUCT_COLUMNS}
                data={visibleProducts}
                getRowKey={(product) => product.id}
                emptyState={
                  <AdminEmptyState
                    title={products.length === 0 ? 'No hay productos registrados' : 'No hay productos con esos filtros'}
                  />
                }
                renderCell={(product, columnKey) => {
                  if (columnKey === 'name') return <span className="font-medium">{product.name}</span>
                  if (columnKey === 'price') return `S/. ${product.price.toFixed(2)}`
                  if (columnKey === 'category') {
                    return categories.find((category) => category.id === product.category_id)?.name || '-'
                  }
                  if (columnKey === 'status') {
                    return (
                      <span
                        className={`inline-block rounded px-2 py-1 text-xs font-medium ${
                          product.is_available
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {product.is_available ? 'Disponible' : 'No disponible'}
                      </span>
                    )
                  }

                  return (
                    <div className="space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEdit(product)}
                        aria-label={`Editar producto ${product.name}`}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(product.id)}
                        aria-label={`Eliminar producto ${product.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )
                }}
              />
              <AdminPagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
