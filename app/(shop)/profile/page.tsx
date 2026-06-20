'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ClientAlert, ClientPageLoader } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useUser } from '@/hooks/use-user'
import { sanitizeText } from '@/lib/security'
import { createClient } from '@/lib/supabase/client'
import { Loader2, Mail, Phone, Save, User } from 'lucide-react'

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
    <div className="space-y-6">
      <Card className="overflow-hidden rounded-[24px] border-[#ead2bb] bg-white shadow-sm">
        <CardHeader className="border-b border-[#ead2bb] bg-[#fffaf2]">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <User className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-2xl font-black">Datos personales</CardTitle>
              <p className="mt-1 text-sm font-semibold text-muted-foreground">
                Estos datos ayudan al equipo a identificarte y coordinar tus pedidos.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 p-5 sm:p-6">
          {error && <ClientAlert variant="error">{error}</ClientAlert>}
          {message && <ClientAlert variant="success">{message}</ClientAlert>}

          <div className="rounded-2xl border border-[#ead2bb] bg-[#fffaf2] p-4">
            <label htmlFor="profile-email" className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">
              Correo electronico
            </label>
            <div className="relative mt-2">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="profile-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="h-12 rounded-xl bg-white pl-12 font-semibold"
              />
            </div>
            <p className="mt-2 text-xs font-semibold text-muted-foreground">
              El correo pertenece a tu sesion y no se cambia desde esta pantalla.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="profile-first-name" className="text-sm font-black text-foreground">
                Nombre
              </label>
              <Input
                id="profile-first-name"
                type="text"
                placeholder="Juan"
                value={profile.first_name}
                onChange={(event) => setProfile({ ...profile, first_name: event.target.value })}
                className="h-12 rounded-xl font-semibold"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-last-name" className="text-sm font-black text-foreground">
                Apellido
              </label>
              <Input
                id="profile-last-name"
                type="text"
                placeholder="Perez"
                value={profile.last_name}
                onChange={(event) => setProfile({ ...profile, last_name: event.target.value })}
                className="h-12 rounded-xl font-semibold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="profile-phone" className="text-sm font-black text-foreground">
              Telefono
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="profile-phone"
                type="tel"
                placeholder="+51 999 999 999"
                value={profile.phone}
                onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
                className="h-12 rounded-xl pl-12 font-semibold"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-[#ead2bb] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold text-muted-foreground">
              Guarda tus cambios antes de volver al menu o iniciar un pedido.
            </p>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="commerce-cta-green h-12 rounded-xl px-6"
              size="lg"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Guardar cambios
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
