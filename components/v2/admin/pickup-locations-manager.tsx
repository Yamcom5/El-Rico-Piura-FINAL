'use client'

import { useState } from 'react'
import { Edit2, Loader2, MapPin, Plus, Power, Trash2 } from 'lucide-react'
import type { PickupLocationV2 } from '@/lib/v2/pickup-locations'
import { AddressMapPicker, type ResolvedLocation } from '@/components/v2/address-map-picker'
import { Button } from '@/components/v2/ui/button'
import { Input } from '@/components/v2/ui/input'
import { Textarea } from '@/components/v2/ui/textarea'

type FormState = {
  name: string
  address: string
  district: string
  city: string
  phone: string
  opening_hours: string
  latitude: string
  longitude: string
  is_active: boolean
  sort_order: string
}

const EMPTY_FORM: FormState = {
  name: '',
  address: '',
  district: '',
  city: '',
  phone: '',
  opening_hours: '',
  latitude: '',
  longitude: '',
  is_active: true,
  sort_order: '0',
}

export function PickupLocationsManager({ initial }: { initial: PickupLocationV2[] }) {
  const [locations, setLocations] = useState(initial)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [formData, setFormData] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const activeCount = locations.filter((location) => location.is_active).length

  const reload = async () => {
    const response = await fetch('/api/admin/pickup-locations', { credentials: 'same-origin' })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'No se pudieron recargar los locales.')
    setLocations(result.pickupLocations)
  }

  const handleAddNew = () => {
    setEditing(null)
    setFormData(EMPTY_FORM)
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleEdit = (location: PickupLocationV2) => {
    setEditing(location.id)
    setFormData({
      name: location.name,
      address: location.address,
      district: location.district,
      city: location.city,
      phone: location.phone || '',
      opening_hours: location.opening_hours || '',
      latitude: location.latitude != null ? String(location.latitude) : '',
      longitude: location.longitude != null ? String(location.longitude) : '',
      is_active: location.is_active,
      sort_order: String(location.sort_order),
    })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleMapResolved = (location: ResolvedLocation) => {
    setFormData((prev) => ({
      ...prev,
      address: location.formattedAddress || [location.street, location.number].filter(Boolean).join(' ') || prev.address,
      district: location.district || prev.district,
      city: location.city || prev.city,
      latitude: String(location.latitude),
      longitude: String(location.longitude),
    }))
  }

  const buildPayload = (data: FormState) => ({
    name: data.name.trim(),
    address: data.address.trim(),
    district: data.district.trim(),
    city: data.city.trim(),
    phone: data.phone.trim(),
    opening_hours: data.opening_hours.trim(),
    latitude: data.latitude.trim() ? Number(data.latitude) : null,
    longitude: data.longitude.trim() ? Number(data.longitude) : null,
    is_active: data.is_active,
    sort_order: Number.isInteger(Number(data.sort_order)) ? Number(data.sort_order) : 0,
  })

  const saveLocation = async (locationId: string | null, payload: ReturnType<typeof buildPayload>) => {
    const response = await fetch(
      locationId ? `/api/admin/pickup-locations/${locationId}` : '/api/admin/pickup-locations',
      {
        method: locationId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      },
    )
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Error al guardar el local.')
  }

  const handleSave = async () => {
    setError('')
    setMessage('')
    if (!formData.name.trim() || !formData.address.trim() || !formData.district.trim() || !formData.city.trim()) {
      setError('Nombre, dirección, distrito y ciudad son requeridos.')
      return
    }

    setSaving(true)
    try {
      await saveLocation(editing, buildPayload(formData))
      await reload()
      setMessage(editing ? 'Local actualizado.' : 'Local creado.')
      setShowForm(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el local.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (location: PickupLocationV2) => {
    setError('')
    setMessage('')
    setUpdatingId(location.id)
    try {
      await saveLocation(location.id, {
        name: location.name,
        address: location.address,
        district: location.district,
        city: location.city,
        phone: location.phone || '',
        opening_hours: location.opening_hours || '',
        latitude: location.latitude,
        longitude: location.longitude,
        is_active: !location.is_active,
        sort_order: location.sort_order,
      })
      await reload()
      setMessage(location.is_active ? 'Local desactivado.' : 'Local activado.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el local.')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este local?')) return
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/admin/pickup-locations/${id}`, { method: 'DELETE', credentials: 'same-origin' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Error al eliminar el local.')
      await reload()
      setMessage('Local eliminado.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el local.')
    }
  }

  return (
    <div className="space-y-6">
      {!showForm && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Registrados</p>
            <p className="mt-1 text-2xl font-bold text-[var(--ink)]">{locations.length}</p>
          </div>
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Activos</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-delivered)]">{activeCount}</p>
          </div>
          <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Inactivos</p>
            <p className="mt-1 text-2xl font-bold text-[var(--status-cancelled)]">{locations.length - activeCount}</p>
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
            {editing ? 'Editar local' : 'Nuevo local'}
          </h2>

          <AddressMapPicker onResolved={handleMapResolved} showCoverageWarning={false} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-sm font-bold text-[var(--ink)]">Nombre *</label>
              <Input
                value={formData.name}
                onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                placeholder="Ej. El Rico Piura - Santa Clara"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-sm font-bold text-[var(--ink)]">Dirección *</label>
              <Input
                value={formData.address}
                onChange={(event) => setFormData({ ...formData, address: event.target.value })}
                placeholder="Ej. Av. Santa Rosa 123"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Distrito *</label>
              <Input
                value={formData.district}
                onChange={(event) => setFormData({ ...formData, district: event.target.value })}
                placeholder="Ej. Ate"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Ciudad *</label>
              <Input
                value={formData.city}
                onChange={(event) => setFormData({ ...formData, city: event.target.value })}
                placeholder="Ej. Lima"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Teléfono</label>
              <Input
                value={formData.phone}
                onChange={(event) => setFormData({ ...formData, phone: event.target.value })}
                placeholder="+51 999 999 999"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Orden</label>
              <Input
                type="number"
                value={formData.sort_order}
                onChange={(event) => setFormData({ ...formData, sort_order: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Latitud</label>
              <Input
                value={formData.latitude}
                onChange={(event) => setFormData({ ...formData, latitude: event.target.value })}
                placeholder="Opcional"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Longitud</label>
              <Input
                value={formData.longitude}
                onChange={(event) => setFormData({ ...formData, longitude: event.target.value })}
                placeholder="Opcional"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-sm font-bold text-[var(--ink)]">Horario</label>
              <Textarea
                className="min-h-20"
                value={formData.opening_hours}
                onChange={(event) => setFormData({ ...formData, opening_hours: event.target.value })}
                placeholder="Ej. Lun-Dom 11:00-22:00"
              />
            </div>
          </div>

          <label className="mt-4 flex items-center gap-2 rounded-[var(--radius-v2)] border border-[var(--border-c)] px-3 py-2.5 text-sm font-bold text-[var(--ink)]">
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={(event) => setFormData({ ...formData, is_active: event.target.checked })}
              className="h-4 w-4"
            />
            Local activo para recojo
          </label>

          <div className="mt-4 flex gap-3">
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
        <Button onClick={handleAddNew}>
          <Plus className="h-4 w-4" />
          Nuevo local
        </Button>
      )}

      {!showForm && (
        <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white">
          <div className="border-b border-[var(--border-c)] p-4">
            <p className="font-bold text-[var(--ink)]">Locales ({locations.length})</p>
          </div>
          {locations.length === 0 ? (
            <p className="p-10 text-center text-[var(--muted)]">No hay locales registrados todavía.</p>
          ) : (
            <div className="grid gap-3 p-4 lg:grid-cols-2">
              {locations.map((location) => (
                <div key={location.id} className="rounded-[var(--radius-v2)] border border-[var(--border-c)] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[var(--ink)]">{location.name}</p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                            location.is_active ? 'bg-[var(--status-delivered)]' : 'bg-[var(--muted-2)]'
                          }`}
                        >
                          {location.is_active ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                      <p className="mt-2 flex items-start gap-2 text-sm text-[var(--muted)]">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                        {location.address}, {location.district}, {location.city}
                      </p>
                      {location.opening_hours && (
                        <p className="mt-1 text-sm text-[var(--muted)]">{location.opening_hours}</p>
                      )}
                      {location.phone && <p className="mt-1 text-sm text-[var(--muted)]">Tel: {location.phone}</p>}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleActive(location)}
                        disabled={updatingId === location.id}
                        aria-label={`${location.is_active ? 'Desactivar' : 'Activar'} ${location.name}`}
                      >
                        {updatingId === location.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Power className="h-4 w-4" />
                        )}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleEdit(location)} aria-label={`Editar ${location.name}`}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDelete(location.id)} aria-label={`Eliminar ${location.name}`}>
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
