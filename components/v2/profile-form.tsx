'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Save, User } from 'lucide-react'
import { sanitizeText } from '@/lib/security'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'

type ProfileData = { first_name: string; last_name: string; phone: string }

type ProfileFormProps = {
  userId: string
  email: string
  initial: ProfileData
}

export function ProfileForm({ userId, email, initial }: ProfileFormProps) {
  const [profile, setProfile] = useState<ProfileData>(initial)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const messageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(messageTimer.current), [])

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
      const { error: updateError } = await supabase.from('profiles').update(safeProfile).eq('id', userId)
      if (updateError) throw updateError

      setProfile(safeProfile)
      setMessage('Perfil actualizado correctamente.')
      clearTimeout(messageTimer.current)
      messageTimer.current = setTimeout(() => setMessage(''), 3000)
    } catch {
      setError('No se pudo guardar el perfil. Intenta nuevamente.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-6">
      <div className="mb-6 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-v2)] bg-[var(--surface-2)] text-[var(--brand)]">
          <User className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--ink)]">Datos personales</h2>
          <p className="text-sm text-[var(--muted)]">Ayudan al equipo a identificarte y coordinar tus pedidos.</p>
        </div>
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

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-sm font-bold text-[var(--ink)]">Correo electrónico</label>
          <Input value={email} disabled />
          <p className="text-xs text-[var(--muted)]">El correo pertenece a tu sesión y no se cambia aquí.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="profile-first-name" className="text-sm font-bold text-[var(--ink)]">
              Nombre
            </label>
            <Input
              id="profile-first-name"
              value={profile.first_name}
              onChange={(event) => setProfile({ ...profile, first_name: event.target.value })}
              placeholder="Juan"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="profile-last-name" className="text-sm font-bold text-[var(--ink)]">
              Apellido
            </label>
            <Input
              id="profile-last-name"
              value={profile.last_name}
              onChange={(event) => setProfile({ ...profile, last_name: event.target.value })}
              placeholder="Pérez"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-phone" className="text-sm font-bold text-[var(--ink)]">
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
      </div>

      <div className="mt-6 flex justify-end border-t border-[var(--border-c)] pt-5">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </div>
    </div>
  )
}
