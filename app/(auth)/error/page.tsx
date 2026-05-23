'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle } from 'lucide-react'

export default function AuthErrorPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Card className="shadow-lg border-destructive/50">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <AlertCircle className="h-16 w-16 text-destructive" />
            </div>
            <CardTitle>Error de autenticación</CardTitle>
            <CardDescription>Algo salió mal durante el proceso de autenticación</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-destructive/5 p-4 rounded-lg border border-destructive/20">
              <p className="text-sm text-foreground">
                Este enlace puede haber expirado o ya ha sido utilizado. Por favor, intenta nuevamente.
              </p>
            </div>

            <div className="space-y-3">
              <Button asChild className="w-full bg-primary hover:bg-primary/90">
                <Link href="/login">Volver al login</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href="/sign-up">Crear nueva cuenta</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
