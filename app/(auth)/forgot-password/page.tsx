'use client'

import type { FormEvent } from 'react'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/auth/auth-captcha'
import { ClientAlert } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { Loader2 } from 'lucide-react'

export default function ForgotPasswordPage() {
  const [resetMode, setResetMode] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [hasRecoverySession, setHasRecoverySession] = useState(false)
  const [checkingSession, setCheckingSession] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  const resetCaptcha = useCallback(() => {
    setCaptchaToken('')
  }, [])

  useEffect(() => {
    const nextResetMode = new URLSearchParams(window.location.search).get('mode') === 'reset'
    setResetMode(nextResetMode)
    setCheckingSession(nextResetMode)
  }, [])

  useEffect(() => {
    if (!resetMode) return

    let mounted = true

    async function checkSession() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!mounted) return
      setHasRecoverySession(Boolean(user))
      setCheckingSession(false)
    }

    checkSession().catch(() => {
      if (!mounted) return
      setHasRecoverySession(false)
      setCheckingSession(false)
    })

    return () => {
      mounted = false
    }
  }, [resetMode])

  const handleRequestReset = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!email.trim()) {
      setError('Ingresa tu correo electrónico.')
      return
    }

    if (isCaptchaEnabled() && !captchaToken) {
      setError('Completa la verificacion anti-bots.')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      const redirectTo = new URL('/auth/callback', window.location.origin)
      redirectTo.searchParams.set('next', '/forgot-password?mode=reset')

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectTo.toString(),
        captchaToken,
      })

      if (error) {
        setError(error.message)
        return
      }

      setMessage('Te enviamos un enlace para restablecer tu contraseña.')
    } catch (error) {
      console.error('Error requesting password reset:', error)
      setError('No se pudo enviar el enlace. Intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  const handleUpdatePassword = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password })

      if (error) {
        setError(error.message)
        return
      }

      setPassword('')
      setConfirmPassword('')
      setMessage('Tu contraseña fue actualizada correctamente.')
    } catch (error) {
      console.error('Error updating password:', error)
      setError('No se pudo actualizar la contraseña. Intenta nuevamente.')
    } finally {
      setLoading(false)
    }
  }

  const isResetReady = resetMode && hasRecoverySession

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-accent/5 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-4xl font-bold text-foreground">El Rico Piura</h1>
          <p className="text-muted-foreground">
            {isResetReady ? 'Crea una nueva contraseña' : 'Recupera el acceso a tu cuenta'}
          </p>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>{isResetReady ? 'Nueva contraseña' : 'Olvidé mi contraseña'}</CardTitle>
            <CardDescription>
              {isResetReady
                ? 'Ingresa una contraseña nueva para tu cuenta.'
                : 'Enviaremos un enlace seguro a tu correo electrónico.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {checkingSession ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {error && <ClientAlert variant="error">{error}</ClientAlert>}
                {message && <ClientAlert variant="success">{message}</ClientAlert>}

                {resetMode && !hasRecoverySession ? (
                  <div className="mt-4 space-y-4">
                    <p className="text-sm text-muted-foreground">
                      El enlace de recuperación no es válido o ya expiró. Solicita uno nuevo.
                    </p>
                    <Button asChild className="w-full bg-primary hover:bg-primary/90">
                      <Link href="/forgot-password">Solicitar nuevo enlace</Link>
                    </Button>
                  </div>
                ) : isResetReady ? (
                  <form onSubmit={handleUpdatePassword} className="mt-4 space-y-4">
                    <div className="space-y-2">
                      <label htmlFor="forgot-new-password" className="text-sm font-medium text-foreground">
                        Nueva contraseña
                      </label>
                      <Input
                        id="forgot-new-password"
                        type="password"
                        placeholder="********"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        disabled={loading}
                        required
                      />
                      <p className="text-xs text-muted-foreground">Mínimo 8 caracteres.</p>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="forgot-confirm-password" className="text-sm font-medium text-foreground">
                        Confirmar contraseña
                      </label>
                      <Input
                        id="forgot-confirm-password"
                        type="password"
                        placeholder="********"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        disabled={loading}
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-primary hover:bg-primary/90"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Actualizando...
                        </>
                      ) : (
                        'Actualizar contraseña'
                      )}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleRequestReset} className="mt-4 space-y-4">
                    <div className="space-y-2">
                      <label htmlFor="forgot-email" className="text-sm font-medium text-foreground">
                        Correo electrónico
                      </label>
                      <Input
                        id="forgot-email"
                        type="email"
                        placeholder="tu@email.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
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
                      className="w-full bg-primary hover:bg-primary/90"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Enviando...
                        </>
                      ) : (
                        'Enviar enlace'
                      )}
                    </Button>
                  </form>
                )}
              </>
            )}

            <div className="mt-6 text-center text-sm">
              <Link href="/login" className="font-semibold text-primary hover:underline">
                Volver al login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
