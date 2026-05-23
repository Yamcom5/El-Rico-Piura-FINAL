'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ClientAlert, ClientPageLoader } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useUser } from '@/hooks/use-user'
import { sanitizeText } from '@/lib/security'
import { createClient } from '@/lib/supabase/client'
import { Loader2 } from 'lucide-react'

interface Profile {
  first_name: string
  last_name: string
  phone: string
}

export default function ProfilePage() {
  const router = useRouter()
  const { user, loading: userLoading } = useUser()
  const [profile, setProfile] = useState<Profile>({
    first_name: '',
    last_name: '',
    phone: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/login')
      return
    }

    if (user) {
      loadProfile()
    }
  }, [user, userLoading, router])

  const loadProfile = async () => {
    setError('')

    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single()

      if (error) throw error
      setProfile(
        data || {
          first_name: '',
          last_name: '',
          phone: '',
        },
      )
    } catch (error) {
      console.error('Error loading profile:', error)
      setError('No se pudo cargar tu perfil. Intenta nuevamente en unos segundos.')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage('')
    setError('')

    try {
      const supabase = createClient()
      const safeProfile = {
        first_name: sanitizeText(profile.first_name, 80),
        last_name: sanitizeText(profile.last_name, 80),
        phone: sanitizeText(profile.phone, 30),
      }

      const { error } = await supabase
        .from('profiles')
        .update(safeProfile)
        .eq('id', user?.id)

      if (error) throw error
      setProfile(safeProfile)
      setMessage('Perfil actualizado correctamente.')
      setTimeout(() => setMessage(''), 3000)
    } catch (error) {
      console.error('Error saving profile:', error)
      setError('No se pudo guardar el perfil. Revisa tus datos e intenta nuevamente.')
    } finally {
      setSaving(false)
    }
  }

  if (userLoading || loading) {
    return <ClientPageLoader label="Cargando tu perfil..." />
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Información personal</CardTitle>
        <CardDescription>Actualiza los datos que usaremos para atender tus pedidos.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && <ClientAlert variant="error">{error}</ClientAlert>}
        {message && <ClientAlert variant="success">{message}</ClientAlert>}

        <div className="space-y-2">
          <label htmlFor="profile-email" className="text-sm font-medium text-foreground">
            Correo electrónico
          </label>
          <Input
            id="profile-email"
            type="email"
            value={user?.email || ''}
            disabled
            className="bg-muted"
          />
          <p className="text-xs text-muted-foreground">No se puede cambiar desde aquí.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="profile-first-name" className="text-sm font-medium text-foreground">
              Nombre
            </label>
            <Input
              id="profile-first-name"
              type="text"
              placeholder="Juan"
              value={profile.first_name}
              onChange={(event) => setProfile({ ...profile, first_name: event.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="profile-last-name" className="text-sm font-medium text-foreground">
              Apellido
            </label>
            <Input
              id="profile-last-name"
              type="text"
              placeholder="Pérez"
              value={profile.last_name}
              onChange={(event) => setProfile({ ...profile, last_name: event.target.value })}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="profile-phone" className="text-sm font-medium text-foreground">
            Teléfono
          </label>
          <Input
            id="profile-phone"
            type="tel"
            placeholder="+51 999 999 999"
            value={profile.phone}
            onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
          />
        </div>

        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-primary hover:bg-primary/90"
          size="lg"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Guardando...
            </>
          ) : (
            'Guardar cambios'
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
