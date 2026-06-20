'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ClientAlert,
  ClientEmptyState,
  ClientPageLoader,
} from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useUser } from '@/hooks/use-user'
import {
  deleteCustomerAddress,
  getCustomerAddresses,
  saveCustomerAddress,
  setDefaultCustomerAddress,
  type CustomerAddress,
} from '@/lib/addresses'
import { createClient } from '@/lib/supabase/client'
import { Check, Edit2, Home, Loader2, MapPin, Plus, Star, Trash2, X } from 'lucide-react'

export default function AddressesPage() {
  const router = useRouter()
  const { user, loading: userLoading } = useUser()
  const [addresses, setAddresses] = useState<CustomerAddress[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    street: '',
    number: '',
    apartment: '',
    district: '',
    city: 'Piura',
    phone: '',
    is_default: false,
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/login')
      return
    }

    if (user) {
      loadAddresses(user.id)
    }
  }, [user, userLoading, router])

  const loadAddresses = async (userId: string) => {
    setError('')

    try {
      const supabase = createClient()
      setAddresses(await getCustomerAddresses(supabase, userId))
    } catch (error) {
      console.error('Error loading addresses:', error)
      setError('No se pudieron cargar tus direcciones.')
    } finally {
      setLoading(false)
    }
  }

  const handleAddNew = () => {
    setEditing(null)
    setFormData({
      street: '',
      number: '',
      apartment: '',
      district: '',
      city: 'Piura',
      phone: '',
      is_default: addresses.length === 0,
    })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleEdit = (address: CustomerAddress) => {
    setEditing(address.id)
    setFormData({
      street: address.street,
      number: address.number,
      apartment: address.apartment || '',
      district: address.district,
      city: address.city,
      phone: address.phone,
      is_default: address.is_default,
    })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!user) {
      router.push('/login')
      return
    }

    setError('')
    setMessage('')

    if (!formData.street || !formData.number || !formData.district || !formData.phone) {
      setError('Completa calle, numero, distrito y telefono para guardar la direccion.')
      return
    }

    setSaving(true)

    try {
      const supabase = createClient()
      await saveCustomerAddress(supabase, user.id, formData, editing)

      await loadAddresses(user.id)
      setMessage(editing ? 'Direccion actualizada correctamente.' : 'Direccion guardada correctamente.')
      setShowForm(false)
    } catch (error) {
      console.error('Error saving address:', error)
      setError('No se pudo guardar la direccion. Intenta nuevamente.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!user) {
      router.push('/login')
      return
    }

    if (!confirm('Estas seguro de que deseas eliminar esta direccion?')) return

    setError('')
    setMessage('')

    try {
      const supabase = createClient()
      await deleteCustomerAddress(supabase, user.id, id)
      await loadAddresses(user.id)
      setMessage('Direccion eliminada correctamente.')
    } catch (error) {
      console.error('Error deleting address:', error)
      setError('No se pudo eliminar la direccion.')
    }
  }

  const handleSetDefault = async (id: string) => {
    if (!user) {
      router.push('/login')
      return
    }

    setError('')
    setMessage('')

    try {
      const supabase = createClient()
      await setDefaultCustomerAddress(supabase, user.id, id)
      await loadAddresses(user.id)
      setMessage('Direccion predeterminada actualizada.')
    } catch (error) {
      console.error('Error setting default:', error)
      setError('No se pudo actualizar la direccion predeterminada.')
    }
  }

  if (userLoading || loading) {
    return <ClientPageLoader label="Cargando tus direcciones..." />
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden rounded-[24px] border-[#ead2bb] bg-white shadow-sm">
        <CardHeader className="border-b border-[#ead2bb] bg-[#fffaf2]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <MapPin className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-2xl font-black">Direcciones</CardTitle>
                <p className="mt-1 text-sm font-semibold text-muted-foreground">
                  Guarda tus puntos de entrega frecuentes para acelerar el checkout.
                </p>
              </div>
            </div>
            {!showForm && (
              <Button onClick={handleAddNew} className="commerce-cta-green h-12 rounded-xl">
                <Plus className="mr-2 h-4 w-4" />
                Agregar direccion
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-5 p-5 sm:p-6">
          {error && <ClientAlert variant="error">{error}</ClientAlert>}
          {message && <ClientAlert variant="success">{message}</ClientAlert>}

          {showForm && (
            <div className="rounded-[22px] border border-[#ead2bb] bg-[#fffaf2] p-4 sm:p-5">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black text-foreground">
                    {editing ? 'Editar direccion' : 'Nueva direccion'}
                  </h2>
                  <p className="text-sm font-semibold text-muted-foreground">
                    Completa los datos necesarios para coordinar la entrega.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                  className="rounded-full"
                  aria-label="Cerrar formulario"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <label htmlFor="address-street" className="text-sm font-black text-foreground">
                    Calle *
                  </label>
                  <Input
                    id="address-street"
                    value={formData.street}
                    onChange={(event) => setFormData({ ...formData, street: event.target.value })}
                    placeholder="Ej: Calle Lima"
                    className="h-12 rounded-xl bg-white font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="address-number" className="text-sm font-black text-foreground">
                    Numero *
                  </label>
                  <Input
                    id="address-number"
                    value={formData.number}
                    onChange={(event) => setFormData({ ...formData, number: event.target.value })}
                    placeholder="Ej: 123"
                    className="h-12 rounded-xl bg-white font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="address-apartment" className="text-sm font-black text-foreground">
                    Apartamento
                  </label>
                  <Input
                    id="address-apartment"
                    value={formData.apartment}
                    onChange={(event) =>
                      setFormData({ ...formData, apartment: event.target.value })
                    }
                    placeholder="Ej: 4B"
                    className="h-12 rounded-xl bg-white font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="address-district" className="text-sm font-black text-foreground">
                    Distrito *
                  </label>
                  <Input
                    id="address-district"
                    value={formData.district}
                    onChange={(event) => setFormData({ ...formData, district: event.target.value })}
                    placeholder="Ej: Piura"
                    className="h-12 rounded-xl bg-white font-semibold"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="address-city" className="text-sm font-black text-foreground">
                    Ciudad *
                  </label>
                  <Input
                    id="address-city"
                    value={formData.city}
                    onChange={(event) => setFormData({ ...formData, city: event.target.value })}
                    placeholder="Ej: Piura"
                    className="h-12 rounded-xl bg-white font-semibold"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label htmlFor="address-phone" className="text-sm font-black text-foreground">
                    Telefono *
                  </label>
                  <Input
                    id="address-phone"
                    value={formData.phone}
                    onChange={(event) => setFormData({ ...formData, phone: event.target.value })}
                    placeholder="+51 999 999 999"
                    className="h-12 rounded-xl bg-white font-semibold"
                  />
                </div>
              </div>

              <label className="mt-5 flex items-center gap-3 rounded-2xl border border-[#ead2bb] bg-white p-4 text-sm font-black text-foreground">
                <input
                  type="checkbox"
                  checked={formData.is_default}
                  onChange={(event) =>
                    setFormData({ ...formData, is_default: event.target.checked })
                  }
                  className="h-4 w-4 rounded"
                />
                Establecer como direccion predeterminada
              </label>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="commerce-cta-green h-12 flex-1 rounded-xl"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    'Guardar direccion'
                  )}
                </Button>
                <Button
                  onClick={() => setShowForm(false)}
                  variant="outline"
                  className="h-12 flex-1 rounded-xl font-black"
                  disabled={saving}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {addresses.length > 0 && !showForm && (
            <div className="grid gap-4">
              {addresses.map((address) => (
                <div
                  key={address.id}
                  className={`rounded-[22px] border p-4 transition hover:shadow-md sm:p-5 ${
                    address.is_default
                      ? 'border-primary/40 bg-primary/5'
                      : 'border-[#ead2bb] bg-[#fffaf2]'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-primary shadow-sm">
                          <Home className="h-5 w-5" />
                        </div>
                        {address.is_default && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-black text-primary-foreground">
                            <Star className="h-3.5 w-3.5" />
                            Predeterminada
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-black text-foreground">
                        {address.street} {address.number}
                        {address.apartment && `, Apt. ${address.apartment}`}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-muted-foreground">
                        {address.district}, {address.city}
                      </p>
                      <p className="text-sm font-semibold text-muted-foreground">Tel: {address.phone}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!address.is_default && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSetDefault(address.id)}
                          className="h-10 rounded-xl font-black"
                          aria-label={`Establecer ${address.street} ${address.number} como direccion predeterminada`}
                        >
                          <Check className="mr-2 h-4 w-4" />
                          Usar
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEdit(address)}
                        className="h-10 rounded-xl font-black"
                        aria-label={`Editar direccion ${address.street} ${address.number}`}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(address.id)}
                        className="h-10 rounded-xl font-black text-destructive hover:text-destructive"
                        aria-label={`Eliminar direccion ${address.street} ${address.number}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {addresses.length === 0 && !showForm && (
            <ClientEmptyState
              icon={<MapPin />}
              title="No tienes direcciones guardadas"
              description="Agrega una direccion frecuente para completar tus pedidos mas rapido."
              actionLabel="Agregar tu primera direccion"
              onAction={handleAddNew}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
