'use client'

import type { FormEvent } from 'react'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/auth/auth-captcha'
import { ClientAlert } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Loader2 } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  const resetCaptcha = useCallback(() => {
    setCaptchaToken('')
  }, [])

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.')
      return
    }

    if (isCaptchaEnabled() && !captchaToken) {
      setError('Completa la verificacion anti-bots.')
      return
    }

    setLoading(true)

    try {
      const redirect = new URLSearchParams(window.location.search).get('redirect')
      const response = await fetch('/auth/sign-in', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          redirect,
          captchaToken,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        setError(result.error ?? 'No se pudo iniciar sesión. Revisa tus credenciales.')
        return
      }

      window.location.replace(result.redirectTo ?? '/shop')
    } catch (error) {
      console.error('Error signing in:', error)
      setError('Ocurrió un error. Por favor intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-accent/5 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-4xl font-bold text-foreground">El Rico Piura</h1>
          <p className="text-muted-foreground">Bienvenido de vuelta</p>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Inicia sesión</CardTitle>
            <CardDescription>Accede a tu cuenta para ver tus pedidos.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              {error && <ClientAlert variant="error">{error}</ClientAlert>}

              <div className="space-y-2">
                <label htmlFor="login-email" className="text-sm font-medium text-foreground">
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

              <div className="space-y-2">
                <label htmlFor="login-password" className="text-sm font-medium text-foreground">
                  Contraseña
                </label>
                <Input
                  id="login-password"
                  type="password"
                  placeholder="********"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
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
                    Iniciando sesión...
                  </>
                ) : (
                  'Inicia sesión'
                )}
              </Button>
            </form>

            <div className="mt-6 space-y-3 text-center text-sm">
              <p className="text-muted-foreground">
                ¿No tienes cuenta?{' '}
                <Link href="/sign-up" className="font-semibold text-primary hover:underline">
                  Regístrate aquí
                </Link>
              </p>
              <p>
                <Link href="/forgot-password" className="text-muted-foreground hover:text-primary">
                  ¿Olvidaste tu contraseña?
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
