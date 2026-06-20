'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/v2/ui/button'

export default function V2Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--status-cancelled)]/10 text-[var(--status-cancelled)]">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-2xl sm:text-3xl">Algo salió mal</h1>
      <p className="mt-2 max-w-md text-sm text-[var(--muted)]">{error.message || 'Ocurrió un error inesperado.'}</p>
      {error.digest && <p className="mt-1 text-xs text-[var(--muted-2)]">Ref: {error.digest}</p>}
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>Reintentar</Button>
        <Button asChild variant="outline">
          <Link href="/v2">Ir al inicio</Link>
        </Button>
      </div>
    </main>
  )
}
