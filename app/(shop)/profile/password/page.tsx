'use client'

import type { FormEvent } from 'react'
import { useCallback, useState } from 'react'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/auth/auth-captcha'
import { ClientAlert } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { Loader2 } from 'lucide-react'

export default function PasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  const resetCaptcha = useCallback(() => {
    setCaptchaToken('')
  }, [])

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!currentPassword) {
      setError('Ingresa tu contraseña actual.')
      return
    }

    if (!newPassword) {
      setError('Ingresa una nueva contraseña.')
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
      setError('Completa la verificacion anti-bots.')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user?.email) {
        throw new Error('No se pudo obtener el correo de tu sesión.')
      }

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
        options: captchaToken ? { captchaToken } : undefined,
      })

      if (verifyError) {
        setError('Tu contraseña actual es incorrecta.')
        return
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (updateError) throw updateError

      setSuccess('Contraseña actualizada correctamente.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error) {
      console.error('Error changing password:', error)
      setError('No se pudo cambiar la contraseña. Intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cambiar contraseña</CardTitle>
        <CardDescription>Actualiza tu contraseña de forma segura.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleChangePassword} className="space-y-6">
          {error && <ClientAlert variant="error">{error}</ClientAlert>}
          {success && <ClientAlert variant="success">{success}</ClientAlert>}

          <div className="space-y-2">
            <label htmlFor="current-password" className="text-sm font-medium text-foreground">
              Contraseña actual *
            </label>
            <Input
              id="current-password"
              type="password"
              placeholder="********"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="new-password" className="text-sm font-medium text-foreground">
              Nueva contraseña *
            </label>
            <Input
              id="new-password"
              type="password"
              placeholder="********"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              disabled={loading}
              required
            />
            <p className="text-xs text-muted-foreground">Mínimo 8 caracteres.</p>
          </div>

          <div className="space-y-2">
            <label htmlFor="confirm-new-password" className="text-sm font-medium text-foreground">
              Confirmar nueva contraseña *
            </label>
            <Input
              id="confirm-new-password"
              type="password"
              placeholder="********"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={loading}
              required
            />
          </div>

          <AuthCaptcha
            onVerify={setCaptchaToken}
            onReset={resetCaptcha}
            resetKey={captchaResetKey}
          />

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary/90 sm:w-auto"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Cambiando...
              </>
            ) : (
              'Cambiar contraseña'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
