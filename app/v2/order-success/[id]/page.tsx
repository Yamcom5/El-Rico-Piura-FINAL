import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getCustomerOrderBundleV2 } from '@/lib/v2/orders'
import { OrderTracker } from '@/components/v2/order-tracker'
import { Button } from '@/components/v2/ui/button'

// Auth-gated via redirect() — force-dynamic so the browser back button can't replay a stale
// cached render from before/after login (Next.js Router Cache would otherwise serve it).
export const dynamic = 'force-dynamic'

export default async function V2OrderSuccessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/v2/login')

  const bundle = await getCustomerOrderBundleV2(supabase, id, user.id)
  if (!bundle) notFound()

  const { order, items } = bundle

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--status-delivered)]/10 text-[var(--status-delivered)]">
        <CheckCircle2 className="h-8 w-8" />
      </div>
      <p className="font-display mt-6 text-xs font-bold uppercase tracking-[0.25em] text-[var(--brand)]">
        Pedido confirmado
      </p>
      <h1 className="mt-2 text-3xl sm:text-4xl">Tu pedido ya está en cocina</h1>
      <p className="mt-2 text-[var(--muted)]">
        Pedido #{order.id.slice(0, 8).toUpperCase()} · S/ {order.total.toFixed(2)}
      </p>

      <div className="mt-8 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        <OrderTracker status={order.status} />
      </div>

      <div className="mt-6 space-y-2 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
        {items.map((item) => (
          <div key={item.id} className="flex justify-between text-sm">
            <span className="text-[var(--ink)]">
              {item.product?.name ?? 'Producto'} ×{item.quantity}
            </span>
            <span className="font-bold text-[var(--brand-ink)]">
              S/ {(item.price_at_purchase * item.quantity).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Button asChild size="lg" className="flex-1">
          <Link href={`/v2/order-details/${order.id}`}>Ver seguimiento</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="flex-1">
          <Link href="/v2/menu">Seguir comprando</Link>
        </Button>
      </div>
    </main>
  )
}
