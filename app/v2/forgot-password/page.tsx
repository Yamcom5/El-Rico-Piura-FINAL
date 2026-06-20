'use client'

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/v2/auth-captcha'
import { AuthCard } from '@/components/v2/auth-card'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'

export default function V2ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ForgotPasswordForm />
    </Suspense>
  )
}

function ForgotPasswordForm() {
  const searchParams = useSearchParams()
  const resetMode = searchParams.get('mode') === 'reset'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [hasRecoverySession, setHasRecoverySession] = useState(false)
  const [checkingSession, setCheckingSession] = useState(resetMode)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  const resetCaptcha = useCallback(() => setCaptchaToken(''), [])

  useEffect(() => {
    if (!resetMode) return
    let mounted = true

    async function checkSession() {
      const supabase = createClient()
      const { data } = await supabase.auth.getUser()
      if (!mounted) return
      setHasRecoverySession(Boolean(data.user))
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
      setError('Completa la verificación anti-bots.')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const redirectTo = new URL('/auth/callback', window.location.origin)
      redirectTo.searchParams.set('next', '/v2/forgot-password?mode=reset')

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectTo.toString(),
        captchaToken,
      })

      if (resetError) {
        setError(resetError.message)
        return
      }
      setMessage('Te enviamos un enlace para restablecer tu contraseña.')
    } catch {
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
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        return
      }
      setPassword('')
      setConfirmPassword('')
      setMessage('Tu contraseña fue actualizada correctamente.')
    } catch {
      setError('No se pudo actualizar la contraseña. Intenta nuevamente.')
    } finally {
      setLoading(false)
    }
  }

  const isResetReady = resetMode && hasRecoverySession

  return (
    <AuthCard
      eyebrow="Seguridad"
      title={isResetReady ? 'Nueva contraseña' : 'Recuperar acceso'}
      subtitle={isResetReady ? 'Crea una clave nueva para volver a entrar.' : 'Te enviaremos un enlace seguro a tu correo.'}
    >
      {checkingSession ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--brand)]" />
        </div>
      ) : (
        <>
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

          {resetMode && !hasRecoverySession ? (
            <div className="space-y-4">
              <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
                <p className="font-bold text-[var(--ink)]">Enlace no válido</p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  El enlace de recuperación expiró o ya fue usado. Solicita uno nuevo.
                </p>
              </div>
              <Button asChild className="w-full">
                <Link href="/v2/forgot-password">Solicitar nuevo enlace</Link>
              </Button>
            </div>
          ) : isResetReady ? (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="flex gap-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
                <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--brand)]" />
                <p className="text-sm text-[var(--muted)]">Usa una contraseña de al menos 8 caracteres.</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="forgot-new-password" className="text-sm font-bold text-[var(--ink)]">
                  Nueva contraseña
                </label>
                <Input
                  id="forgot-new-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={loading}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="forgot-confirm-password" className="text-sm font-bold text-[var(--ink)]">
                  Confirmar contraseña
                </label>
                <Input
                  id="forgot-confirm-password"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  disabled={loading}
                  required
                />
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                {loading ? 'Actualizando…' : 'Actualizar contraseña'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="forgot-email" className="text-sm font-bold text-[var(--ink)]">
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

              <AuthCaptcha onVerify={setCaptchaToken} onReset={resetCaptcha} resetKey={captchaResetKey} />

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                {loading ? 'Enviando…' : 'Enviar enlace'}
              </Button>
            </form>
          )}
        </>
      )}

      <Button asChild variant="outline" className="mt-5 w-full">
        <Link href="/v2/login">Volver al login</Link>
      </Button>
    </AuthCard>
  )
}
