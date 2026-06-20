import Link from 'next/link'
import { CheckCircle2, MailCheck, ShoppingBag } from 'lucide-react'
import { AuthCard } from '@/components/v2/auth-card'
import { Button } from '@/components/v2/ui/button'

export default function V2SignUpSuccessPage() {
  return (
    <AuthCard eyebrow="Registro exitoso" title="Revisa tu correo">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--status-delivered)]/10 text-[var(--status-delivered)]">
        <CheckCircle2 className="h-7 w-7" />
      </div>

      <div className="mt-5 flex gap-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)]" />
        <div>
          <p className="font-bold text-[var(--ink)]">Paso siguiente</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Abre tu correo y confirma tu cuenta desde el enlace recibido. Luego podrás iniciar sesión.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Button asChild>
          <Link href="/v2/login">Volver al login</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/v2/menu">
            <ShoppingBag className="h-4 w-4" />
            Ver menú
          </Link>
        </Button>
      </div>

      <p className="mt-4 text-center text-xs text-[var(--muted)]">
        Si no recibiste el email, revisa spam o vuelve a intentar desde login.
      </p>
    </AuthCard>
  )
}
