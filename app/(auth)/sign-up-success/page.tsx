'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle2 } from 'lucide-react'

export default function SignUpSuccessPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-accent/5 px-4">
      <div className="w-full max-w-md">
        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <div className="mb-4 flex justify-center">
              <CheckCircle2 className="h-16 w-16 text-green-600" />
            </div>
            <CardTitle>¡Registro exitoso!</CardTitle>
            <CardDescription>Hemos enviado un email de confirmación.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-lg bg-muted p-4">
              <p className="mb-2 text-sm text-foreground">
                <strong>Paso siguiente:</strong>
              </p>
              <p className="text-sm text-muted-foreground">
                Revisa tu email y haz clic en el enlace de confirmación. Esto te permitirá
                iniciar sesión en tu cuenta.
              </p>
            </div>

            <div className="space-y-3">
              <Button asChild className="w-full bg-primary hover:bg-primary/90">
                <Link href="/login">Volver al login</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href="/shop">Continuar comprando</Link>
              </Button>
            </div>

            <p className="text-center text-xs text-muted-foreground">
              Si no recibiste el email, revisa tu carpeta de spam o{' '}
              <Link href="/login" className="text-primary hover:underline">
                intenta de nuevo
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
