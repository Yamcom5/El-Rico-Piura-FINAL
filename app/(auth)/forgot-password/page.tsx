'use client'

import type { FormEvent } from 'react'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/auth/auth-captcha'
import { ClientAlert } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { ArrowLeft, KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react'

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
      setError('Ingresa tu correo electronico.')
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

      setMessage('Te enviamos un enlace para restablecer tu contrasena.')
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
      setError('La contrasena debe tener al menos 8 caracteres.')
      return
    }

    if (password !== confirmPassword) {
      setError('Las contrasenas no coinciden.')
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
      setMessage('Tu contrasena fue actualizada correctamente.')
    } catch (error) {
      console.error('Error updating password:', error)
      setError('No se pudo actualizar la contrasena. Intenta nuevamente.')
    } finally {
      setLoading(false)
    }
  }

  const isResetReady = resetMode && hasRecoverySession

  return (
    <div className="menu-stage flex min-h-screen items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full max-w-lg">
        <div className="mb-6 text-center">
          <p className="text-xs font-black uppercase tracking-[0.35em] text-primary">
            Seguridad
          </p>
          <h1 className="mt-3 text-4xl font-black uppercase leading-none text-foreground">
            {isResetReady ? 'Nueva contrasena' : 'Recuperar acceso'}
          </h1>
          <p className="mt-3 text-sm font-semibold text-muted-foreground">
            {isResetReady
              ? 'Crea una clave nueva para volver a entrar.'
              : 'Te enviaremos un enlace seguro a tu correo.'}
          </p>
        </div>

        <Card className="overflow-hidden rounded-[28px] border-[#ead2bb] bg-white shadow-[0_18px_45px_rgba(49,24,10,0.12)]">
          <CardHeader className="border-b border-[#ead2bb] bg-[#fffaf2]">
            <CardTitle className="flex items-center gap-3 text-2xl font-black">
              {isResetReady ? <KeyRound className="h-6 w-6 text-primary" /> : <Mail className="h-6 w-6 text-primary" />}
              {isResetReady ? 'Actualiza tu clave' : 'Enlace de recuperacion'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 sm:p-6">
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
                    <div className="rounded-2xl border border-[#ead2bb] bg-[#fffaf2] p-4">
                      <p className="font-black text-foreground">Enlace no valido</p>
                      <p className="mt-1 text-sm font-semibold text-muted-foreground">
                        El enlace de recuperacion expiro o ya fue usado. Solicita uno nuevo.
                      </p>
                    </div>
                    <Button asChild className="commerce-cta-green h-12 w-full rounded-xl">
                      <Link href="/forgot-password">Solicitar nuevo enlace</Link>
                    </Button>
                  </div>
                ) : isResetReady ? (
                  <form onSubmit={handleUpdatePassword} className="mt-4 space-y-5">
                    <div className="rounded-2xl border border-[#ead2bb] bg-[#fffaf2] p-4">
                      <ShieldCheck className="mb-2 h-5 w-5 text-primary" />
                      <p className="text-sm font-semibold text-muted-foreground">
                        Usa una contrasena de al menos 8 caracteres.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="forgot-new-password" className="text-sm font-black text-foreground">
                        Nueva contrasena
                      </label>
                      <Input
                        id="forgot-new-password"
                        type="password"
                        placeholder="********"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        disabled={loading}
                        required
                        className="h-12 rounded-xl font-semibold"
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="forgot-confirm-password" className="text-sm font-black text-foreground">
                        Confirmar contrasena
                      </label>
                      <Input
                        id="forgot-confirm-password"
                        type="password"
                        placeholder="********"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        disabled={loading}
                        required
                        className="h-12 rounded-xl font-semibold"
                      />
                    </div>

                    <Button type="submit" disabled={loading} className="commerce-cta-green h-12 w-full rounded-xl">
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Actualizando...
                        </>
                      ) : (
                        'Actualizar contrasena'
                      )}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleRequestReset} className="mt-4 space-y-5">
                    <div className="space-y-2">
                      <label htmlFor="forgot-email" className="text-sm font-black text-foreground">
                        Correo electronico
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="forgot-email"
                          type="email"
                          placeholder="tu@email.com"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          disabled={loading}
                          required
                          className="h-12 rounded-xl pl-12 font-semibold"
                        />
                      </div>
                    </div>

                    <AuthCaptcha
                      onVerify={setCaptchaToken}
                      onReset={resetCaptcha}
                      resetKey={captchaResetKey}
                    />

                    <Button type="submit" disabled={loading} className="commerce-cta-green h-12 w-full rounded-xl">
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

            <Button asChild variant="outline" className="mt-6 h-12 w-full rounded-xl font-black">
              <Link href="/login">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al login
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
