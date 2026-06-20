'use client'

import { Suspense, useCallback, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowRight, Loader2 } from 'lucide-react'
import { safeInternalPath } from '@/lib/security'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/v2/auth-captcha'
import { AuthCard } from '@/components/v2/auth-card'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'

export default function V2LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  )
}

function LoginForm() {
  const searchParams = useSearchParams()
  const redirectTo = safeInternalPath(searchParams.get('redirectTo'), '')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  const resetCaptcha = useCallback(() => setCaptchaToken(''), [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.')
      return
    }
    if (isCaptchaEnabled() && !captchaToken) {
      setError('Completa la verificación anti-bots.')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/auth/sign-in', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, captchaToken }),
      })
      const result = await response.json()

      if (!response.ok) {
        setError(result.error ?? 'No se pudo iniciar sesión. Revisa tus credenciales.')
        return
      }

      const destination = redirectTo || result.redirectTo || '/'
      window.location.replace(destination)
    } catch {
      setError('Ocurrió un error. Por favor intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  return (
    <AuthCard eyebrow="Bienvenido" title="Inicia sesión" subtitle="Pide más rápido y revisa tus pedidos.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-[var(--radius-v2)] bg-[var(--status-cancelled)]/10 p-3 text-sm font-bold text-[var(--status-cancelled)]">
            {error}
          </p>
        )}

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="text-sm font-bold text-[var(--ink)]">
            Correo electrónico
          </label>
          <Input
            id="login-email"
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={loading}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="text-sm font-bold text-[var(--ink)]">
            Contraseña
          </label>
          <Input
            id="login-password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={loading}
            required
          />
        </div>

        <AuthCaptcha onVerify={setCaptchaToken} onReset={resetCaptcha} resetKey={captchaResetKey} />

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          {loading ? 'Iniciando…' : 'Iniciar sesión'}
        </Button>
      </form>

      <div className="mt-5 space-y-2 text-center text-sm">
        <p className="text-[var(--muted)]">
          ¿No tienes cuenta?{' '}
          <Link href="/sign-up" className="font-bold text-[var(--brand)]">
            Regístrate
          </Link>
        </p>
        <Link href="/forgot-password" className="font-bold text-[var(--muted)] hover:text-[var(--brand)]">
          ¿Olvidaste tu contraseña?
        </Link>
      </div>

      <Button asChild variant="outline" className="mt-5 w-full">
        <Link href="/menu">Continuar como invitado</Link>
      </Button>
    </AuthCard>
  )
}
