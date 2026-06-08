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
import { Edit2, Loader2, Plus, Power, Trash2 } from 'lucide-react'

interface Category {
  id: string
  name: string
  description?: string | null
  is_active: boolean
}

const emptyForm = {
  name: '',
  description: '',
  is_active: true,
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [formMessage, setFormMessage] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  useEffect(() => {
    loadCategories()
  }, [])

  const activeCount = useMemo(
    () => categories.filter((category) => category.is_active).length,
    [categories],
  )

  const loadCategories = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('order_index', { ascending: true })

      if (error) throw error
      setCategories((data || []) as Category[])
    } catch (error) {
      console.error('Error loading categories:', error)
      setFormError('No se pudieron cargar las categorías.')
    } finally {
      setLoading(false)
    }
  }

  const handleAddNew = () => {
    setEditing(null)
    setFormData(emptyForm)
    setFormError('')
    setFormMessage('')
    setShowForm(true)
  }

  const handleEdit = (category: Category) => {
    setEditing(category.id)
    setFormData({
      name: category.name,
      description: category.description || '',
      is_active: category.is_active,
    })
    setFormError('')
    setFormMessage('')
    setShowForm(true)
  }

  const saveCategory = async (categoryId: string | null, payload: typeof emptyForm) => {
    const response = await fetch(categoryId ? `/api/admin/categories/${categoryId}` : '/api/admin/categories', {
      method: categoryId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    })
    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.error || 'Error al guardar la categoría.')
    }
  }

  const handleSave = async () => {
    setFormError('')
    setFormMessage('')

    if (!formData.name.trim()) {
      setFormError('Por favor ingresa el nombre de la categoría.')
      return
    }

    setSaving(true)

    try {
      await saveCategory(editing, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        is_active: formData.is_active,
      })
      await loadCategories()
      setFormMessage(editing ? 'Categoría actualizada correctamente.' : 'Categoría creada correctamente.')
      setShowForm(false)
    } catch (error) {
      console.error('Error saving category:', error)
      setFormError(error instanceof Error ? error.message : 'Error al guardar la categoría.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (category: Category) => {
    setFormError('')
    setFormMessage('')
    setUpdatingId(category.id)

    try {
      await saveCategory(category.id, {
        name: category.name,
        description: category.description || '',
        is_active: !category.is_active,
      })
      await loadCategories()
      setFormMessage(
        category.is_active
          ? 'Categoría desactivada correctamente.'
          : 'Categoría activada correctamente.',
      )
    } catch (error) {
      console.error('Error updating category status:', error)
      setFormError(error instanceof Error ? error.message : 'No se pudo actualizar la categoría.')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta categoría?')) return

    try {
      setFormError('')
      setFormMessage('')
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Error al eliminar la categoría.')
      }
      await loadCategories()
      setFormMessage('Categoría eliminada correctamente.')
    } catch (error) {
      console.error('Error deleting category:', error)
      setFormError(error instanceof Error ? error.message : 'Error al eliminar la categoría.')
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Categorías"
        description="Gestión de categorías visibles en el catálogo."
        action={!showForm && (
          <Button onClick={handleAddNew} className="bg-primary hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" />
            Nueva categoría
          </Button>
        )}
      />

      {!showForm && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="section-card">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Registradas</p>
              <p className="mt-1 text-2xl font-bold">{categories.length}</p>
            </CardContent>
          </Card>
          <Card className="section-card">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Activas</p>
              <p className="mt-1 text-2xl font-bold text-green-700">{activeCount}</p>
            </CardContent>
          </Card>
          <Card className="section-card">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Inactivas</p>
              <p className="mt-1 text-2xl font-bold text-red-700">{categories.length - activeCount}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <AdminStatusMessage error={formError} message={formMessage} />

      {showForm && (
        <Card className="section-card overflow-hidden">
          <CardHeader className="border-b bg-muted/40">
            <CardTitle>{editing ? 'Editar categoría' : 'Nueva categoría'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            <div className="space-y-2">
              <label htmlFor="category-name" className="text-sm font-medium">
                Nombre *
              </label>
              <Input
                id="category-name"
                value={formData.name}
                onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                placeholder="Ej. Ceviches"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="category-description" className="text-sm font-medium">
                Descripción
              </label>
              <Textarea
                id="category-description"
                value={formData.description}
                onChange={(event) => setFormData({ ...formData, description: event.target.value })}
                className="min-h-24"
                placeholder="Texto breve para identificar la categoría."
              />
            </div>
            <label
              htmlFor="category-is-active"
              className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-medium text-foreground"
            >
              <input
                id="category-is-active"
                type="checkbox"
                checked={formData.is_active}
                onChange={(event) => setFormData({ ...formData, is_active: event.target.checked })}
                className="rounded"
              />
              Categoría activa en el catálogo
            </label>
            <AdminFormActions saving={saving} onSave={handleSave} onCancel={() => setShowForm(false)} />
          </CardContent>
        </Card>
      )}

      {!showForm && (
        <Card className="section-card overflow-hidden">
          <CardHeader className="border-b bg-muted/30">
            <CardTitle className="text-lg">Categorías ({categories.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {categories.length > 0 ? (
              <div className="grid gap-3 lg:grid-cols-2">
                {categories.map((category) => (
                  <div key={category.id} className="rounded-xl border bg-background/80 p-4 shadow-xs transition hover:border-primary/30 hover:shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-foreground">{category.name}</p>
                          <AdminStatusBadge
                            active={category.is_active}
                            activeLabel="Activa"
                            inactiveLabel="Inactiva"
                          />
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {category.description || 'Sin descripción registrada.'}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => handleToggleActive(category)}
                          disabled={updatingId === category.id}
                          aria-label={`${category.is_active ? 'Desactivar' : 'Activar'} categoría ${category.name}`}
                          title={category.is_active ? 'Desactivar' : 'Activar'}
                        >
                          {updatingId === category.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Power className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => handleEdit(category)}
                          aria-label={`Editar categoría ${category.name}`}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => handleDelete(category.id)}
                          aria-label={`Eliminar categoría ${category.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <AdminEmptyState title="No hay categorías registradas" />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
