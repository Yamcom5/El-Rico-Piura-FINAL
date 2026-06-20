'use client'

import type { FormEvent } from 'react'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AuthCaptcha, isCaptchaEnabled } from '@/components/auth/auth-captcha'
import { ClientAlert } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { ArrowRight, Loader2, LockKeyhole, Mail, Sparkles, UserRound } from 'lucide-react'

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
      setError('Ingresa tu correo electronico.')
      return
    }

    if (password.length < 8) {
      setError('La contrasena debe tener al menos 8 caracteres.')
      return
    }

    if (password !== confirmPassword) {
      setError('Las contrasenas no coinciden.')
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
      setError('Ocurrio un error. Por favor intenta nuevamente.')
    } finally {
      setLoading(false)
      setCaptchaResetKey((current) => current + 1)
    }
  }

  return (
    <div className="menu-stage min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-8 lg:grid-cols-[460px_1fr]">
        <section>
          <div className="mb-6 text-center lg:text-left">
            <p className="text-xs font-black uppercase tracking-[0.35em] text-primary">
              Nueva cuenta
            </p>
            <h1 className="mt-3 text-4xl font-black uppercase leading-none text-foreground">
              Registrate
            </h1>
            <p className="mt-3 text-sm font-semibold text-muted-foreground">
              Crea una cuenta para guardar direcciones y hacer seguimiento de tus pedidos.
            </p>
          </div>

          <Card className="overflow-hidden rounded-[28px] border-[#ead2bb] bg-white shadow-[0_18px_45px_rgba(49,24,10,0.12)]">
            <CardHeader className="border-b border-[#ead2bb] bg-[#fffaf2]">
              <CardTitle className="flex items-center gap-3 text-2xl font-black">
                <Sparkles className="h-6 w-6 text-primary" />
                Crear cuenta
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 sm:p-6">
              <form onSubmit={handleSignUp} className="space-y-5">
                {error && <ClientAlert variant="error">{error}</ClientAlert>}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label htmlFor="sign-up-first-name" className="text-sm font-black text-foreground">
                      Nombre
                    </label>
                    <Input
                      id="sign-up-first-name"
                      placeholder="Juan"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      disabled={loading}
                      required
                      className="h-12 rounded-xl font-semibold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="sign-up-last-name" className="text-sm font-black text-foreground">
                      Apellido
                    </label>
                    <Input
                      id="sign-up-last-name"
                      placeholder="Perez"
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      disabled={loading}
                      required
                      className="h-12 rounded-xl font-semibold"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="sign-up-email" className="text-sm font-black text-foreground">
                    Correo electronico
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="sign-up-email"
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

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label htmlFor="sign-up-password" className="text-sm font-black text-foreground">
                      Contrasena
                    </label>
                    <div className="relative">
                      <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="sign-up-password"
                        type="password"
                        placeholder="********"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        disabled={loading}
                        required
                        className="h-12 rounded-xl pl-12 font-semibold"
                      />
                    </div>
                    <p className="text-xs font-semibold text-muted-foreground">Minimo 8 caracteres.</p>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="sign-up-confirm-password" className="text-sm font-black text-foreground">
                      Confirmar
                    </label>
                    <Input
                      id="sign-up-confirm-password"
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

                <AuthCaptcha
                  onVerify={setCaptchaToken}
                  onReset={resetCaptcha}
                  resetKey={captchaResetKey}
                />

                <Button type="submit" disabled={loading} className="commerce-cta-green h-12 w-full rounded-xl">
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Registrando...
                    </>
                  ) : (
                    <>
                      Crear cuenta
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-6 text-center text-sm font-semibold text-muted-foreground">
                Ya tienes cuenta?{' '}
                <Link href="/login" className="font-black text-primary hover:underline">
                  Inicia sesion
                </Link>
              </div>

              <Button asChild variant="outline" className="mt-5 h-12 w-full rounded-xl font-black">
                <Link href="/menu">Continuar como invitado</Link>
              </Button>
            </CardContent>
          </Card>
        </section>

        <section className="hidden overflow-hidden rounded-[32px] border border-[#ead2bb] bg-[#1f6b36] p-8 text-white shadow-[0_20px_55px_rgba(49,24,10,0.16)] lg:block">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#c8f000] text-[#1f2b12]">
            <UserRound className="h-8 w-8" />
          </div>
          <p className="mt-16 text-xs font-black uppercase tracking-[0.35em] text-[#ffe16a]">
            Cuenta cliente
          </p>
          <h2 className="mt-4 max-w-xl text-6xl font-black uppercase leading-none">
            Tus pedidos quedan a mano.
          </h2>
          <p className="mt-6 max-w-md text-base font-semibold text-white/75">
            Guarda direcciones, consulta estados y completa nuevas compras con menos pasos.
          </p>
        </section>
      </div>
    </div>
  )
}
