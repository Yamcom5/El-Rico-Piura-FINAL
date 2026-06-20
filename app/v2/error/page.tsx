import Link from 'next/link'
import { AlertCircle } from 'lucide-react'
import { AuthCard } from '@/components/v2/auth-card'
import { Button } from '@/components/v2/ui/button'

export default function V2AuthErrorPage() {
  return (
    <AuthCard eyebrow="Algo salió mal" title="Error de autenticación">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--status-cancelled)]/10 text-[var(--status-cancelled)]">
        <AlertCircle className="h-7 w-7" />
      </div>
      <p className="mt-5 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4 text-sm text-[var(--muted)]">
        Este enlace puede haber expirado o ya fue utilizado. Intenta nuevamente.
      </p>
      <div className="mt-5 space-y-2">
        <Button asChild className="w-full">
          <Link href="/v2/login">Volver al login</Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link href="/v2/sign-up">Crear nueva cuenta</Link>
        </Button>
      </div>
    </AuthCard>
  )
}
