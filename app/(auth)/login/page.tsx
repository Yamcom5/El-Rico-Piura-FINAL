'use client'

import type { FormEvent } from 'react'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/auth/auth-captcha'
import { ClientAlert } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ArrowRight, Loader2, LockKeyhole, Mail, ShoppingBag, UserRound } from 'lucide-react'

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
      setError('Ingresa tu correo y contrasena.')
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
        setError(result.error ?? 'No se pudo iniciar sesion. Revisa tus credenciales.')
        return
      }

      window.location.replace(result.redirectTo ?? '/shop')
    } catch (error) {
      console.error('Error signing in:', error)
      setError('Ocurrio un error. Por favor intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  return (
    <div className="menu-stage min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-8 lg:grid-cols-[1fr_460px]">
        <section className="hidden overflow-hidden rounded-[32px] border border-[#ead2bb] bg-[#1f6b36] p-8 text-white shadow-[0_20px_55px_rgba(49,24,10,0.16)] lg:block">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#c8f000] text-[#1f2b12]">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <p className="mt-16 text-xs font-black uppercase tracking-[0.35em] text-[#ffe16a]">
            El Rico Piura
          </p>
          <h1 className="mt-4 max-w-xl text-6xl font-black uppercase leading-none">
            Entra y pide sin repetir datos.
          </h1>
          <div className="mt-10 grid gap-3">
            {['Guarda tus direcciones frecuentes', 'Consulta tus pedidos recientes', 'Completa compras mas rapido'].map((item) => (
              <div key={item} className="rounded-2xl bg-white/10 p-4 font-bold ring-1 ring-white/15">
                {item}
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-6 text-center lg:text-left">
            <p className="text-xs font-black uppercase tracking-[0.35em] text-primary">
              Bienvenido
            </p>
            <h2 className="mt-3 text-4xl font-black uppercase leading-none text-foreground">
              Inicia sesion
            </h2>
            <p className="mt-3 text-sm font-semibold text-muted-foreground">
              Accede a tu cuenta para pedir, revisar direcciones y seguir tus ordenes.
            </p>
          </div>

          <Card className="overflow-hidden rounded-[28px] border-[#ead2bb] bg-white shadow-[0_18px_45px_rgba(49,24,10,0.12)]">
            <CardHeader className="border-b border-[#ead2bb] bg-[#fffaf2]">
              <CardTitle className="flex items-center gap-3 text-2xl font-black">
                <UserRound className="h-6 w-6 text-primary" />
                Tu cuenta
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 sm:p-6">
              <form onSubmit={handleLogin} className="space-y-5">
                {error && <ClientAlert variant="error">{error}</ClientAlert>}

                <div className="space-y-2">
                  <label htmlFor="login-email" className="text-sm font-black text-foreground">
                    Correo electronico
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="login-email"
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

                <div className="space-y-2">
                  <label htmlFor="login-password" className="text-sm font-black text-foreground">
                    Contrasena
                  </label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="********"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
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
                      Iniciando...
                    </>
                  ) : (
                    <>
                      Iniciar sesion
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-6 grid gap-3 text-center text-sm font-semibold">
                <p className="text-muted-foreground">
                  No tienes cuenta?{' '}
                  <Link href="/sign-up" className="font-black text-primary hover:underline">
                    Registrate
                  </Link>
                </p>
                <Link href="/forgot-password" className="font-bold text-muted-foreground hover:text-primary">
                  Olvidaste tu contrasena?
                </Link>
              </div>

              <Button asChild variant="outline" className="mt-5 h-12 w-full rounded-xl font-black">
                <Link href="/menu">Continuar como invitado</Link>
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}
