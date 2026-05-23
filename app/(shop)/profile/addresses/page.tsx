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
import { Check, Edit2, Loader2, MapPin, Plus, Trash2 } from 'lucide-react'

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
      setError('Completa calle, número, distrito y teléfono para guardar la dirección.')
      return
    }

    setSaving(true)

    try {
      const supabase = createClient()
      await saveCustomerAddress(supabase, user.id, formData, editing)

      await loadAddresses(user.id)
      setMessage(editing ? 'Dirección actualizada correctamente.' : 'Dirección guardada correctamente.')
      setShowForm(false)
    } catch (error) {
      console.error('Error saving address:', error)
      setError('No se pudo guardar la dirección. Intenta nuevamente.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!user) {
      router.push('/login')
      return
    }

    if (!confirm('¿Estás seguro de que deseas eliminar esta dirección?')) return

    setError('')
    setMessage('')

    try {
      const supabase = createClient()
      await deleteCustomerAddress(supabase, user.id, id)
      await loadAddresses(user.id)
      setMessage('Dirección eliminada correctamente.')
    } catch (error) {
      console.error('Error deleting address:', error)
      setError('No se pudo eliminar la dirección.')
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
      setMessage('Dirección predeterminada actualizada.')
    } catch (error) {
      console.error('Error setting default:', error)
      setError('No se pudo actualizar la dirección predeterminada.')
    }
  }

  if (userLoading || loading) {
    return <ClientPageLoader label="Cargando tus direcciones..." />
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Direcciones</h1>
          <p className="mt-1 text-muted-foreground">Administra tus direcciones frecuentes.</p>
        </div>
        {!showForm && (
          <Button onClick={handleAddNew} className="bg-primary hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" />
            Agregar dirección
          </Button>
        )}
      </div>

      {error && <ClientAlert variant="error">{error}</ClientAlert>}
      {message && <ClientAlert variant="success">{message}</ClientAlert>}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editing ? 'Editar dirección' : 'Nueva dirección'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="address-street" className="text-sm font-medium text-foreground">
                  Calle *
                </label>
                <Input
                  id="address-street"
                  value={formData.street}
                  onChange={(event) => setFormData({ ...formData, street: event.target.value })}
                  placeholder="Ej: Calle Lima"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="address-number" className="text-sm font-medium text-foreground">
                  Número *
                </label>
                <Input
                  id="address-number"
                  value={formData.number}
                  onChange={(event) => setFormData({ ...formData, number: event.target.value })}
                  placeholder="Ej: 123"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="address-apartment" className="text-sm font-medium text-foreground">
                  Apartamento
                </label>
                <Input
                  id="address-apartment"
                  value={formData.apartment}
                  onChange={(event) =>
                    setFormData({ ...formData, apartment: event.target.value })
                  }
                  placeholder="Ej: 4B"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="address-district" className="text-sm font-medium text-foreground">
                  Distrito *
                </label>
                <Input
                  id="address-district"
                  value={formData.district}
                  onChange={(event) => setFormData({ ...formData, district: event.target.value })}
                  placeholder="Ej: Piura"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="address-city" className="text-sm font-medium text-foreground">
                  Ciudad *
                </label>
                <Input
                  id="address-city"
                  value={formData.city}
                  onChange={(event) => setFormData({ ...formData, city: event.target.value })}
                  placeholder="Ej: Piura"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="address-phone" className="text-sm font-medium text-foreground">
                  Teléfono *
                </label>
                <Input
                  id="address-phone"
                  value={formData.phone}
                  onChange={(event) => setFormData({ ...formData, phone: event.target.value })}
                  placeholder="+51 999 999 999"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="default"
                checked={formData.is_default}
                onChange={(event) =>
                  setFormData({ ...formData, is_default: event.target.checked })
                }
                className="rounded"
              />
              <label htmlFor="default" className="text-sm font-medium text-foreground">
                Establecer como dirección predeterminada
              </label>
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

      {addresses.length > 0 && !showForm && (
        <div className="space-y-4">
          {addresses.map((address) => (
            <Card key={address.id}>
              <CardContent className="pt-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-foreground">
                        {address.street} {address.number}
                        {address.apartment && `, Apt. ${address.apartment}`}
                      </h3>
                      {address.is_default && (
                        <span className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground">
                          Predeterminada
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {address.district}, {address.city}
                    </p>
                    <p className="text-sm text-muted-foreground">Tel: {address.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!address.is_default && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSetDefault(address.id)}
                        aria-label={`Establecer ${address.street} ${address.number} como dirección predeterminada`}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(address)}
                      aria-label={`Editar dirección ${address.street} ${address.number}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(address.id)}
                      aria-label={`Eliminar dirección ${address.street} ${address.number}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {addresses.length === 0 && !showForm && (
        <ClientEmptyState
          icon={<MapPin />}
          title="No tienes direcciones guardadas"
          description="Agrega una dirección frecuente para completar tus pedidos más rápido."
          actionLabel="Agregar tu primera dirección"
          onAction={handleAddNew}
        />
      )}
    </div>
  )
}
