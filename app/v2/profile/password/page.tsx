'use client'

import { useCallback, useState, type FormEvent } from 'react'
import { KeyRound, Loader2, Lock } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/v2/auth-captcha'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'

export default function V2ProfilePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  const resetCaptcha = useCallback(() => setCaptchaToken(''), [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!currentPassword) {
      setError('Ingresa tu contraseña actual.')
      return
    }
    if (newPassword.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }
    if (currentPassword === newPassword) {
      setError('La nueva contraseña debe ser diferente a la actual.')
      return
    }
    if (isCaptchaEnabled() && !captchaToken) {
      setError('Completa la verificación anti-bots.')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user?.email) throw new Error('No se pudo obtener tu correo.')

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
        options: captchaToken ? { captchaToken } : undefined,
      })
      if (verifyError) {
        setError('Tu contraseña actual es incorrecta.')
        return
      }

      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
      if (updateError) throw updateError

      setSuccess('Contraseña actualizada correctamente.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch {
      setError('No se pudo cambiar la contraseña. Intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  return (
    <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-6">
      <div className="mb-6 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-v2)] bg-[var(--surface-2)] text-[var(--brand)]">
          <Lock className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--ink)]">Seguridad</h2>
          <p className="text-sm text-[var(--muted)]">Cambia tu contraseña verificando primero tu acceso actual.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-[var(--radius-v2)] bg-[var(--status-cancelled)]/10 p-3 text-sm font-bold text-[var(--status-cancelled)]">
            {error}
          </p>
        )}
        {success && (
          <p className="rounded-[var(--radius-v2)] bg-[var(--status-delivered)]/10 p-3 text-sm font-bold text-[var(--status-delivered)]">
            {success}
          </p>
        )}

        <div className="space-y-1.5">
          <label htmlFor="current-password" className="text-sm font-bold text-[var(--ink)]">
            Contraseña actual *
          </label>
          <Input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            disabled={loading}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="new-password" className="text-sm font-bold text-[var(--ink)]">
              Nueva contraseña *
            </label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              disabled={loading}
              required
            />
            <p className="text-xs text-[var(--muted)]">Mínimo 8 caracteres.</p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="confirm-new-password" className="text-sm font-bold text-[var(--ink)]">
              Confirmar nueva *
            </label>
            <Input
              id="confirm-new-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={loading}
              required
            />
          </div>
        </div>

        <AuthCaptcha onVerify={setCaptchaToken} onReset={resetCaptcha} resetKey={captchaResetKey} />

        <div className="flex justify-end border-t border-[var(--border-c)] pt-5">
          <Button type="submit" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {loading ? 'Cambiando…' : 'Cambiar contraseña'}
          </Button>
        </div>
      </form>
    </div>
  )
}
