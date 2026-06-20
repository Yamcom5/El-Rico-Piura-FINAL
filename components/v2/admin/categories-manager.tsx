'use client'

import { useState } from 'react'
import { Edit2, Loader2, Plus, Power, Trash2 } from 'lucide-react'
import type { AdminCategoryV2 } from '@/lib/v2/admin'
import { Button } from '@/components/v2/ui/button'
import { Input } from '@/components/v2/ui/input'
import { Textarea } from '@/components/v2/ui/textarea'

type FormState = { name: string; description: string; is_active: boolean }
const EMPTY_FORM: FormState = { name: '', description: '', is_active: true }

export function CategoriesManager({ initial }: { initial: AdminCategoryV2[] }) {
  const [categories, setCategories] = useState(initial)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [formData, setFormData] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const activeCount = categories.filter((category) => category.is_active).length

  const reload = async () => {
    const response = await fetch('/api/admin/categories', { credentials: 'same-origin' })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'No se pudieron recargar las categorías.')
    setCategories(result.categories)
  }

  const handleAddNew = () => {
    setEditing(null)
    setFormData(EMPTY_FORM)
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleEdit = (category: AdminCategoryV2) => {
    setEditing(category.id)
    setFormData({ name: category.name, description: category.description || '', is_active: category.is_active })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const saveCategory = async (categoryId: string | null, payload: FormState) => {
    const response = await fetch(categoryId ? `/api/admin/categories/${categoryId}` : '/api/admin/categories', {
      method: categoryId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Error al guardar la categoría.')
  }

  const handleSave = async () => {
    setError('')
    setMessage('')
    if (!formData.name.trim()) {
      setError('Ingresa el nombre de la categoría.')
      return
    }

    setSaving(true)
    try {
      await saveCategory(editing, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        is_active: formData.is_active,
      })
      await reload()
      setMessage(editing ? 'Categoría actualizada.' : 'Categoría creada.')
      setShowForm(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar la categoría.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (category: AdminCategoryV2) => {
    setError('')
    setMessage('')
    setUpdatingId(category.id)
    try {
      await saveCategory(category.id, {
        name: category.name,
        description: category.description || '',
        is_active: !category.is_active,
      })
      await reload()
      setMessage(category.is_active ? 'Categoría desactivada.' : 'Categoría activada.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la categoría.')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta categoría?')) return
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/admin/categories/${id}`, { method: 'DELETE', credentials: 'same-origin' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Error al eliminar la categoría.')
      await reload()
      setMessage('Categoría eliminada.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar la categoría.')
    }
  }

  return (
    <div className="space-y-6">
      {!showForm && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Registradas</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ink)]">{categories.length}</p>
          </div>
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Activas</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-delivered)]">{activeCount}</p>
          </div>
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Inactivas</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-cancelled)]">{categories.length - activeCount}</p>
          </div>
        </div>
      )}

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
            {editing ? 'Editar categoría' : 'Nueva categoría'}
          </h2>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="category-name" className="text-sm font-bold text-[var(--ink)]">
                Nombre *
              </label>
              <Input
                id="category-name"
                value={formData.name}
                onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                placeholder="Ej. Ceviches"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="category-description" className="text-sm font-bold text-[var(--ink)]">
                Descripción
              </label>
              <Textarea
                id="category-description"
                className="min-h-24"
                value={formData.description}
                onChange={(event) => setFormData({ ...formData, description: event.target.value })}
                placeholder="Texto breve para identificar la categoría."
              />
            </div>
            <label className="flex items-center gap-2 rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 py-2.5 text-sm font-bold text-[var(--ink)]">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(event) => setFormData({ ...formData, is_active: event.target.checked })}
                className="h-4 w-4"
              />
              Categoría activa en el catálogo
            </label>

            <div className="flex gap-3">
              <Button onClick={handleSave} disabled={saving} className="flex-1">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? 'Guardando…' : 'Guardar'}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)} disabled={saving} className="flex-1">
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <Button onClick={handleAddNew}>
          <Plus className="h-4 w-4" />
          Nueva categoría
        </Button>
      )}

      {!showForm && (
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
          <div className="border-b border-[var(--border-c)] p-4">
            <p className="font-bold text-[var(--ink)]">Categorías ({categories.length})</p>
          </div>
          {categories.length === 0 ? (
            <p className="p-10 text-center text-[var(--muted)]">No hay categorías registradas.</p>
          ) : (
            <div className="grid gap-3 p-4 lg:grid-cols-2">
              {categories.map((category) => (
                <div key={category.id} className="rounded-[var(--radius-v2)] border border-[var(--border-c)] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[var(--ink)]">{category.name}</p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                            category.is_active ? 'bg-[var(--status-delivered)]' : 'bg-[var(--muted-2)]'
                          }`}
                        >
                          {category.is_active ? 'Activa' : 'Inactiva'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[var(--muted)]">
                        {category.description || 'Sin descripción registrada.'}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleActive(category)}
                        disabled={updatingId === category.id}
                        aria-label={`${category.is_active ? 'Desactivar' : 'Activar'} ${category.name}`}
                      >
                        {updatingId === category.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Power className="h-4 w-4" />
                        )}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleEdit(category)} aria-label={`Editar ${category.name}`}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDelete(category.id)} aria-label={`Eliminar ${category.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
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
