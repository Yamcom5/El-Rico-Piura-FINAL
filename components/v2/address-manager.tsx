'use client'

import { useState } from 'react'
import { Check, Home, Loader2, MapPin, Pencil, Plus, Star, Trash2, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  deleteCustomerAddressV2,
  saveCustomerAddressV2,
  setDefaultCustomerAddressV2,
  type AddressFormDataV2,
  type CustomerAddressV2,
} from '@/lib/v2/addresses'
import { AddressMapPicker, type ResolvedLocation } from '@/components/v2/address-map-picker'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'

const EMPTY_FORM: AddressFormDataV2 = {
  street: '',
  number: '',
  apartment: '',
  district: '',
  city: 'Piura',
  phone: '',
  is_default: false,
}

export function AddressManager({ userId, initial }: { userId: string; initial: CustomerAddressV2[] }) {
  const [addresses, setAddresses] = useState(initial)
  const [editing, setEditing] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState<AddressFormDataV2>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pendingId, setPendingId] = useState<string | null>(null)

  const reload = async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
    setAddresses((data || []) as CustomerAddressV2[])
  }

  const handleAddNew = () => {
    setEditing(null)
    setFormData({ ...EMPTY_FORM, is_default: addresses.length === 0 })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleEdit = (address: CustomerAddressV2) => {
    setEditing(address.id)
    setFormData({
      street: address.street,
      number: address.number,
      apartment: address.apartment || '',
      district: address.district,
      city: address.city,
      phone: address.phone,
      is_default: address.is_default,
      formatted_address: address.formatted_address ?? undefined,
      google_place_id: address.google_place_id ?? undefined,
      latitude: address.latitude ?? undefined,
      longitude: address.longitude ?? undefined,
      location_source: address.location_source ?? undefined,
      reference_note: address.reference_note ?? undefined,
    })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleMapResolved = (location: ResolvedLocation) => {
    setFormData((prev) => ({
      ...prev,
      street: location.street || prev.street,
      number: location.number || prev.number,
      district: location.district || prev.district,
      city: location.city || prev.city,
      formatted_address: location.formattedAddress,
      google_place_id: location.googlePlaceId,
      latitude: location.latitude,
      longitude: location.longitude,
      location_source: 'map',
    }))
  }

  const handleSave = async () => {
    setError('')
    setMessage('')
    if (!formData.street || !formData.number || !formData.district || !formData.phone) {
      setError('Completa calle, número, distrito y teléfono.')
      return
    }

    setSaving(true)
    try {
      const supabase = createClient()
      await saveCustomerAddressV2(supabase, userId, formData, editing)
      await reload()
      setMessage(editing ? 'Dirección actualizada.' : 'Dirección guardada.')
      setShowForm(false)
    } catch {
      setError('No se pudo guardar la dirección. Intenta nuevamente.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (pendingId) return
    if (!confirm('¿Eliminar esta dirección?')) return
    setError('')
    setMessage('')
    setPendingId(id)
    try {
      const supabase = createClient()
      await deleteCustomerAddressV2(supabase, userId, id)
      await reload()
      setMessage('Dirección eliminada.')
    } catch {
      setError('No se pudo eliminar la dirección.')
    } finally {
      setPendingId(null)
    }
  }

  const handleSetDefault = async (id: string) => {
    if (pendingId) return
    setError('')
    setMessage('')
    setPendingId(id)
    try {
      const supabase = createClient()
      await setDefaultCustomerAddressV2(supabase, userId, id)
      await reload()
      setMessage('Dirección predeterminada actualizada.')
    } catch {
      setError('No se pudo actualizar la dirección predeterminada.')
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-v2)] bg-[var(--surface-2)] text-[var(--brand)]">
            <MapPin className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">Direcciones</h2>
            <p className="text-sm text-[var(--muted)]">Guarda tus puntos de entrega frecuentes.</p>
          </div>
        </div>
        {!showForm && (
          <Button onClick={handleAddNew} size="sm">
            <Plus className="h-4 w-4" />
            Agregar dirección
          </Button>
        )}
      </div>

      {error && (
        <p className="mb-4 rounded-[var(--radius-v2)] bg-[var(--status-cancelled)]/10 p-3 text-sm font-bold text-[var(--status-cancelled)]">
          {error}
        </p>
      )}
      {message && (
        <p className="mb-4 rounded-[var(--radius-v2)] bg-[var(--status-delivered)]/10 p-3 text-sm font-bold text-[var(--status-delivered)]">
          {message}
        </p>
      )}

      {showForm && (
        <div className="mb-5 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="font-bold text-[var(--ink)]">{editing ? 'Editar dirección' : 'Nueva dirección'}</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              disabled={saving}
              aria-label="Cerrar formulario"
              className="text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <AddressMapPicker onResolved={handleMapResolved} />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-sm font-bold text-[var(--ink)]">Calle *</label>
              <Input
                value={formData.street}
                onChange={(event) => setFormData({ ...formData, street: event.target.value })}
                placeholder="Ej: Calle Lima"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Número *</label>
              <Input
                value={formData.number}
                onChange={(event) => setFormData({ ...formData, number: event.target.value })}
                placeholder="Ej: 123"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Apartamento</label>
              <Input
                value={formData.apartment}
                onChange={(event) => setFormData({ ...formData, apartment: event.target.value })}
                placeholder="Ej: 4B"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Distrito *</label>
              <Input
                value={formData.district}
                onChange={(event) => setFormData({ ...formData, district: event.target.value })}
                placeholder="Ej: Piura"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-[var(--ink)]">Ciudad *</label>
              <Input
                value={formData.city}
                onChange={(event) => setFormData({ ...formData, city: event.target.value })}
                placeholder="Ej: Piura"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-sm font-bold text-[var(--ink)]">Teléfono *</label>
              <Input
                value={formData.phone}
                onChange={(event) => setFormData({ ...formData, phone: event.target.value })}
                placeholder="+51 999 999 999"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-sm font-bold text-[var(--ink)]">Referencia (opcional)</label>
              <Input
                value={formData.reference_note ?? ''}
                onChange={(event) => setFormData({ ...formData, reference_note: event.target.value })}
                placeholder="Ej: Frente al parque, casa de rejas verdes"
              />
            </div>
          </div>

          <label className="mt-4 flex items-center gap-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-4 text-sm font-bold text-[var(--ink)]">
            <input
              type="checkbox"
              checked={formData.is_default}
              onChange={(event) => setFormData({ ...formData, is_default: event.target.checked })}
              className="h-4 w-4"
            />
            Establecer como predeterminada
          </label>

          <div className="mt-4 flex gap-3">
            <Button onClick={handleSave} disabled={saving} className="flex-1">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? 'Guardando…' : 'Guardar dirección'}
            </Button>
            <Button onClick={() => setShowForm(false)} variant="outline" disabled={saving} className="flex-1">
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {!showForm && addresses.length > 0 && (
        <div className="space-y-3">
          {addresses.map((address) => (
            <div
              key={address.id}
              className={`rounded-[var(--radius-v2)] border p-4 sm:p-5 ${
                address.is_default ? 'border-[var(--brand)] bg-[var(--brand)]/5' : 'border-[var(--border-c)]'
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-v2)] bg-[var(--surface-2)] text-[var(--brand)]">
                      <Home className="h-4 w-4" />
                    </span>
                    {address.is_default && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand)] px-3 py-1 text-xs font-bold text-white">
                        <Star className="h-3 w-3" />
                        Predeterminada
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-[var(--ink)]">
                    {address.street} {address.number}
                    {address.apartment && `, Apt. ${address.apartment}`}
                  </h3>
                  <p className="text-sm text-[var(--muted)]">
                    {address.district}, {address.city}
                  </p>
                  <p className="text-sm text-[var(--muted)]">Tel: {address.phone}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!address.is_default && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSetDefault(address.id)}
                      disabled={pendingId === address.id}
                    >
                      {pendingId === address.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      Usar
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => handleEdit(address)} aria-label="Editar dirección">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(address.id)}
                    disabled={pendingId === address.id}
                    aria-label="Eliminar dirección"
                  >
                    {pendingId === address.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!showForm && addresses.length === 0 && (
        <div className="rounded-[var(--radius-v2)] border border-dashed border-[var(--border-c)] p-8 text-center">
          <MapPin className="mx-auto h-7 w-7 text-[var(--muted)]" />
          <p className="mt-3 font-bold text-[var(--ink)]">No tienes direcciones guardadas</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Agrega una para completar tus pedidos más rápido.</p>
          <Button onClick={handleAddNew} className="mt-4">
            Agregar tu primera dirección
          </Button>
        </div>
      )}
    </div>
  )
}
