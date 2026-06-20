'use client'

import type { FormEvent } from 'react'
import { useCallback, useState } from 'react'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/auth/auth-captcha'
import { ClientAlert } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { KeyRound, Loader2, Lock, ShieldCheck } from 'lucide-react'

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
      setError('Ingresa tu contrasena actual.')
      return
    }

    if (!newPassword) {
      setError('Ingresa una nueva contrasena.')
      return
    }

    if (newPassword.length < 8) {
      setError('La nueva contrasena debe tener al menos 8 caracteres.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Las contrasenas no coinciden.')
      return
    }

    if (currentPassword === newPassword) {
      setError('La nueva contrasena debe ser diferente a la actual.')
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
        throw new Error('No se pudo obtener el correo de tu sesion.')
      }

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
        options: captchaToken ? { captchaToken } : undefined,
      })

      if (verifyError) {
        setError('Tu contrasena actual es incorrecta.')
        return
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (updateError) throw updateError

      setSuccess('Contrasena actualizada correctamente.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error) {
      console.error('Error changing password:', error)
      setError('No se pudo cambiar la contrasena. Intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  return (
    <Card className="overflow-hidden rounded-[24px] border-[#ead2bb] bg-white shadow-sm">
      <CardHeader className="border-b border-[#ead2bb] bg-[#fffaf2]">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-2xl font-black">Seguridad</CardTitle>
            <p className="mt-1 text-sm font-semibold text-muted-foreground">
              Cambia tu contrasena verificando primero tu acceso actual.
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleChangePassword} className="space-y-6">
          {error && <ClientAlert variant="error">{error}</ClientAlert>}
          {success && <ClientAlert variant="success">{success}</ClientAlert>}

          <div className="rounded-2xl border border-[#ead2bb] bg-[#fffaf2] p-4">
            <div className="flex gap-3">
              <Lock className="mt-1 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="font-black text-foreground">Recomendacion</p>
                <p className="text-sm font-semibold text-muted-foreground">
                  Usa una contrasena unica de al menos 8 caracteres y evita repetir la anterior.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="current-password" className="text-sm font-black text-foreground">
              Contrasena actual *
            </label>
            <Input
              id="current-password"
              type="password"
              placeholder="********"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              disabled={loading}
              required
              className="h-12 rounded-xl font-semibold"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="new-password" className="text-sm font-black text-foreground">
                Nueva contrasena *
              </label>
              <Input
                id="new-password"
                type="password"
                placeholder="********"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                disabled={loading}
                required
                className="h-12 rounded-xl font-semibold"
              />
              <p className="text-xs font-semibold text-muted-foreground">Minimo 8 caracteres.</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="confirm-new-password" className="text-sm font-black text-foreground">
                Confirmar nueva contrasena *
              </label>
              <Input
                id="confirm-new-password"
                type="password"
                placeholder="********"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                disabled={loading}
                required
                className="h-12 rounded-xl font-semibold"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#ead2bb] p-4">
            <AuthCaptcha
              onVerify={setCaptchaToken}
              onReset={resetCaptcha}
              resetKey={captchaResetKey}
            />
          </div>

          <div className="flex flex-col gap-3 border-t border-[#ead2bb] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold text-muted-foreground">
              El cambio se aplica directamente a tu cuenta.
            </p>
            <Button
              type="submit"
              disabled={loading}
              className="commerce-cta-green h-12 rounded-xl px-6"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cambiando...
                </>
              ) : (
                <>
                  <KeyRound className="mr-2 h-4 w-4" />
                  Cambiar contrasena
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
