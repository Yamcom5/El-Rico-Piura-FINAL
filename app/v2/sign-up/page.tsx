'use client'

import { useCallback, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/v2/auth-captcha'
import { AuthCard } from '@/components/v2/auth-card'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'

export default function V2SignUpPage() {
  const router = useRouter()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  const resetCaptcha = useCallback(() => setCaptchaToken(''), [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (!firstName.trim() || !lastName.trim()) {
      setError('Completa tu nombre y apellido.')
      return
    }
    if (!email.trim()) {
      setError('Ingresa tu correo electrónico.')
      return
    }
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }
    if (isCaptchaEnabled() && !captchaToken) {
      setError('Completa la verificación anti-bots.')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent('/v2')}`,
          captchaToken,
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            role: 'cliente',
          },
        },
      })

      if (signUpError) {
        setError(signUpError.message)
        return
      }

      router.push('/v2/sign-up-success')
    } catch {
      setError('Ocurrió un error. Por favor intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  return (
    <AuthCard eyebrow="Nueva cuenta" title="Regístrate" subtitle="Guarda direcciones y sigue tus pedidos.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-[var(--radius-v2)] bg-[var(--status-cancelled)]/10 p-3 text-sm font-bold text-[var(--status-cancelled)]">
            {error}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="sign-up-first-name" className="text-sm font-bold text-[var(--ink)]">
              Nombre
            </label>
            <Input
              id="sign-up-first-name"
              placeholder="Juan"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              disabled={loading}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="sign-up-last-name" className="text-sm font-bold text-[var(--ink)]">
              Apellido
            </label>
            <Input
              id="sign-up-last-name"
              placeholder="Pérez"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              disabled={loading}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="sign-up-email" className="text-sm font-bold text-[var(--ink)]">
            Correo electrónico
          </label>
          <Input
            id="sign-up-email"
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={loading}
            required
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="sign-up-password" className="text-sm font-bold text-[var(--ink)]">
              Contraseña
            </label>
            <Input
              id="sign-up-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={loading}
              required
            />
            <p className="text-xs text-[var(--muted)]">Mínimo 8 caracteres.</p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="sign-up-confirm-password" className="text-sm font-bold text-[var(--ink)]">
              Confirmar
            </label>
            <Input
              id="sign-up-confirm-password"
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={loading}
              required
            />
          </div>
        </div>

        <AuthCaptcha onVerify={setCaptchaToken} onReset={resetCaptcha} resetKey={captchaResetKey} />

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          {loading ? 'Registrando…' : 'Crear cuenta'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-[var(--muted)]">
        ¿Ya tienes cuenta?{' '}
        <Link href="/v2/login" className="font-bold text-[var(--brand)]">
          Inicia sesión
        </Link>
      </p>

      <Button asChild variant="outline" className="mt-5 w-full">
        <Link href="/v2/menu">Continuar como invitado</Link>
      </Button>
    </AuthCard>
  )
}
