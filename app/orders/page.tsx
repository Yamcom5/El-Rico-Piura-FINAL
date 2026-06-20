import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, ShoppingBag } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getCustomerOrdersV2 } from '@/lib/v2/orders'
import { OrderStatusBadge } from '@/components/v2/order-status-badge'
import { SectionHeading } from '@/components/v2/section-heading'
import { Button } from '@/components/v2/ui/button'

// Auth-gated via redirect() — force-dynamic so the browser back button can't replay a stale
// cached render from before/after login (Next.js Router Cache would otherwise serve it).
export const dynamic = 'force-dynamic'

export default async function V2OrdersPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/orders')

  const orders = await getCustomerOrdersV2(supabase, user.id)

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SectionHeading eyebrow="Seguimiento" title="Mis pedidos" align="left" className="mb-8" />

      {orders.length === 0 ? (
        <div className="rounded-[var(--radius-v2)] border border-dashed border-[var(--border-c)] p-10 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-[var(--muted)]" />
          <p className="mt-3 font-bold text-[var(--ink)]">No tienes pedidos todavía</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Explora el menú y haz tu primer pedido.</p>
          <Button asChild className="mt-4">
            <Link href="/menu">Ir al menú</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/order-details/${order.id}`}
              className="flex items-center justify-between gap-4 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5 transition hover:border-[var(--brand)]"
            >
              <div>
                <p className="font-mono text-sm font-bold text-[var(--muted)]">
                  #{order.id.slice(0, 8).toUpperCase()}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <OrderStatusBadge status={order.status} />
                  <span className="text-xs text-[var(--muted)]">
                    {new Date(order.created_at).toLocaleDateString('es-PE')}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold text-[var(--brand-ink)]">S/ {order.total.toFixed(2)}</span>
                <ArrowRight className="h-4 w-4 text-[var(--muted)]" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}
