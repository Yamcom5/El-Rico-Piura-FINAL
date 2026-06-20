'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle2, MailCheck, ShoppingBag } from 'lucide-react'

export default function SignUpSuccessPage() {
  return (
    <div className="menu-stage flex min-h-screen items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full max-w-xl">
        <Card className="overflow-hidden rounded-[32px] border-[#ead2bb] bg-white shadow-[0_20px_55px_rgba(49,24,10,0.14)]">
          <div className="bg-[#1f6b36] p-8 text-center text-white">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#c8f000] text-[#1f2b12]">
              <CheckCircle2 className="h-11 w-11" />
            </div>
            <p className="mt-6 text-xs font-black uppercase tracking-[0.35em] text-[#ffe16a]">
              Registro exitoso
            </p>
            <h1 className="mt-3 text-4xl font-black uppercase leading-none">
              Revisa tu correo
            </h1>
          </div>

          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-black">Cuenta creada</CardTitle>
            <p className="text-sm font-semibold text-muted-foreground">
              Enviamos un email de confirmacion para activar tu acceso.
            </p>
          </CardHeader>
          <CardContent className="space-y-6 p-5 sm:p-6">
            <div className="rounded-2xl border border-[#ead2bb] bg-[#fffaf2] p-5">
              <div className="flex gap-3">
                <MailCheck className="mt-1 h-6 w-6 shrink-0 text-primary" />
                <div>
                  <p className="font-black text-foreground">Paso siguiente</p>
                  <p className="mt-1 text-sm font-semibold text-muted-foreground">
                    Abre tu correo y confirma tu cuenta desde el enlace recibido. Luego podras iniciar sesion.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Button asChild className="commerce-cta-green h-12 rounded-xl">
                <Link href="/login">Volver al login</Link>
              </Button>
              <Button asChild variant="outline" className="h-12 rounded-xl font-black">
                <Link href="/menu">
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  Ver menu
                </Link>
              </Button>
            </div>

            <p className="text-center text-xs font-semibold text-muted-foreground">
              Si no recibiste el email, revisa spam o vuelve a intentar desde login.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
