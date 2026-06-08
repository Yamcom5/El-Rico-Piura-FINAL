'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, CheckCircle2, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function CartPage() {
  const { items, removeItem, updateQuantity, clearCart, total } = useCart()
  const router = useRouter()
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const deliveryFee = 5

  if (items.length === 0) {
    return (
      <div className="page-shell py-20">
        <div className="soft-panel mx-auto max-w-xl space-y-6 p-10 text-center">
          <ShoppingCart className="mx-auto h-16 w-16 text-primary" />
          <h2 className="text-3xl font-black text-foreground">Tu carrito esta vacio</h2>
          <p className="text-lg text-muted-foreground">Agrega platos del menu para iniciar tu pedido.</p>
          <Button asChild size="lg" className="commerce-cta">
            <Link href="/shop">Ver menu</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="page-shell py-8 sm:py-10">
      <div className="mb-8 rounded-2xl border bg-card/90 p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Pedido en curso</p>
            <h1 className="mt-1 text-4xl font-black text-foreground">Tu carrito</h1>
            <p className="mt-2 text-muted-foreground">
              {itemCount} {itemCount === 1 ? 'producto listo' : 'productos listos'} para confirmar.
            </p>
          </div>
          <Button variant="outline" onClick={() => router.push('/shop')}>
            Seguir agregando
          </Button>
        </div>
        <div className="mt-6 grid gap-2 sm:grid-cols-3">
          {['Carrito', 'Entrega', 'Pago'].map((step, index) => (
            <div
              key={step}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-black ${
                index === 0 ? 'border-primary bg-primary/10 text-primary' : 'bg-muted/35 text-muted-foreground'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {step}
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          {items.map((item) => {
            const itemKey = item.cartKey || item.productId
            const lineTotal = item.price * item.quantity

            return (
              <Card key={itemKey} className="menu-card overflow-hidden">
                <CardContent className="p-4 sm:p-5">
                  <div className="grid gap-4 sm:grid-cols-[112px_1fr_auto] sm:items-center">
                    <div className="h-28 overflow-hidden rounded-xl bg-muted sm:h-24 sm:w-28">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.productName} className="h-full w-full object-cover" />
                      ) : null}
                    </div>

                    <div className="min-w-0">
                      <h3 className="line-clamp-2 text-lg font-black text-foreground">{item.productName}</h3>
                      {item.optionsLabel && (
                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">{item.optionsLabel}</p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <p className="text-lg font-black text-primary">S/ {item.price.toFixed(2)}</p>
                        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-black text-secondary-foreground">
                          Total S/ {lineTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(itemKey)}
                        aria-label={`Eliminar ${item.productName} del carrito`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>

                      <div className="flex items-center gap-2 rounded-xl border bg-card p-1">
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => updateQuantity(itemKey, item.quantity - 1)}
                          aria-label={`Disminuir cantidad de ${item.productName}`}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center font-black">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                          aria-label={`Aumentar cantidad de ${item.productName}`}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div>
          <Card className="sticky top-24 border-primary/20 shadow-xl shadow-primary/10">
            <CardHeader>
              <CardTitle className="text-xl font-black">Resumen de orden</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl bg-muted/40 p-4">
                <div className="mb-4 rounded-xl bg-card p-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Pedido</p>
                  <p className="mt-1 text-2xl font-black text-foreground">{itemCount} items</p>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-semibold">S/ {total.toFixed(2)}</span>
                </div>
                <div className="mt-2 flex justify-between text-sm">
                  <span className="text-muted-foreground">Envio estimado</span>
                  <span className="font-semibold">S/ {deliveryFee.toFixed(2)}</span>
                </div>
                <div className="mt-4 flex justify-between border-t pt-4 text-xl font-black">
                  <span>Total</span>
                  <span className="text-primary">S/ {(total + deliveryFee).toFixed(2)}</span>
                </div>
              </div>
              <Button className="commerce-cta h-12 w-full text-base" size="lg" onClick={() => router.push('/checkout')}>
                Continuar al pago
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" className="w-full" onClick={() => router.push('/shop')}>
                Seguir comprando
              </Button>
              <Button variant="ghost" className="w-full text-destructive" onClick={() => clearCart()}>
                Limpiar carrito
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
