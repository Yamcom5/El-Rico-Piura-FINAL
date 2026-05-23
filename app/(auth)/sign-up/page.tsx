'use client'

import type { FormEvent } from 'react'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/auth/auth-captcha'
import { ClientAlert } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { Loader2 } from 'lucide-react'

export default function SignUpPage() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaResetKey, setCaptchaResetKey] = useState(0)
  const router = useRouter()

  const resetCaptcha = useCallback(() => {
    setCaptchaToken('')
  }, [])

  const handleSignUp = async (event: FormEvent) => {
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
      setError('Completa la verificacion anti-bots.')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
            `${window.location.origin}/auth/callback`,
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

      router.push('/sign-up-success')
    } catch (error) {
      console.error('Error signing up:', error)
      setError('Ocurrió un error. Por favor intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-accent/5 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-4xl font-bold text-foreground">El Rico Piura</h1>
          <p className="text-muted-foreground">Crea tu cuenta</p>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Registro</CardTitle>
            <CardDescription>Regístrate para hacer pedidos.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignUp} className="space-y-4">
              {error && <ClientAlert variant="error">{error}</ClientAlert>}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label htmlFor="sign-up-first-name" className="text-sm font-medium text-foreground">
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
                <div className="space-y-2">
                  <label htmlFor="sign-up-last-name" className="text-sm font-medium text-foreground">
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

              <div className="space-y-2">
                <label htmlFor="sign-up-email" className="text-sm font-medium text-foreground">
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

              <div className="space-y-2">
                <label htmlFor="sign-up-password" className="text-sm font-medium text-foreground">
                  Contraseña
                </label>
                <Input
                  id="sign-up-password"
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
                <label htmlFor="sign-up-confirm-password" className="text-sm font-medium text-foreground">
                  Confirmar contraseña
                </label>
                <Input
                  id="sign-up-confirm-password"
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
                className="w-full bg-primary hover:bg-primary/90"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Registrando...
                  </>
                ) : (
                  'Crear cuenta'
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                ¿Ya tienes cuenta?{' '}
                <Link href="/login" className="font-semibold text-primary hover:underline">
                  Inicia sesión
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 text-center">
          <Button asChild variant="outline" className="w-full">
            <Link href="/shop">Continuar como invitado</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
