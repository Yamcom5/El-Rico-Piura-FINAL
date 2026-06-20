'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, CheckCircle2, Minus, Plus, ShoppingBag, ShoppingCart, Trash2 } from 'lucide-react'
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
      <div className="menu-stage min-h-[70vh]">
        <div className="page-shell py-16 sm:py-24">
          <div className="menu-hero-card mx-auto max-w-xl space-y-6 p-8 text-center sm:p-10">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-primary">
              <ShoppingCart className="h-10 w-10" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">Pedido pendiente</p>
              <h2 className="mt-2 text-3xl font-black text-foreground">Tu carrito esta vacio</h2>
              <p className="mt-3 text-base font-medium leading-7 text-muted-foreground">
                Agrega platos del menu para iniciar tu pedido.
              </p>
            </div>
            <Button asChild size="lg" className="commerce-cta h-12 px-7 text-base font-black">
              <Link href="/menu">Ver menu</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const orderTotal = total + deliveryFee

  return (
    <div className="menu-stage min-h-screen pb-28 lg:pb-10">
      <div className="page-shell py-5 sm:py-8">
        <div className="menu-hero-card mb-6 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/10 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-primary">
                <ShoppingBag className="h-4 w-4" />
                Pedido en curso
              </div>
              <h1 className="mt-3 text-4xl font-black uppercase leading-none text-foreground sm:text-5xl">
                Tu carrito
              </h1>
              <p className="mt-3 max-w-xl text-sm font-semibold leading-6 text-muted-foreground sm:text-base">
                {itemCount} {itemCount === 1 ? 'producto listo' : 'productos listos'} para confirmar. Revisa cantidades y extras antes de continuar.
              </p>
            </div>
            <Button variant="outline" onClick={() => router.push('/menu')} className="h-11 rounded-xl font-black">
              Seguir agregando
            </Button>
          </div>
          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            {['Carrito', 'Entrega', 'Pago'].map((step, index) => (
              <div
                key={step}
                className={`flex min-h-11 items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-black ${
                  index === 0
                    ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/15'
                    : 'border-border bg-card text-muted-foreground'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {step}
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
          <div className="space-y-3">
            {items.map((item) => {
              const itemKey = item.cartKey || item.productId
              const lineTotal = item.price * item.quantity

              return (
                <Card key={itemKey} className="overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:border-primary/25 hover:shadow-xl hover:shadow-primary/8">
                  <CardContent className="p-3 sm:p-4">
                    <div className="grid grid-cols-[92px_1fr] gap-3 sm:grid-cols-[116px_1fr_auto] sm:items-center sm:gap-4">
                      <div className="relative h-24 overflow-hidden rounded-2xl bg-muted sm:h-28 sm:w-28">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.productName} className="h-full w-full object-cover" />
                        ) : (
                          <div className="menu-texture h-full w-full" />
                        )}
                        <span className="absolute bottom-2 left-2 rounded-full bg-white/92 px-2 py-0.5 text-xs font-black text-primary shadow">
                          x{item.quantity}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="line-clamp-2 text-base font-black leading-tight text-foreground sm:text-lg">
                            {item.productName}
                          </h3>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeItem(itemKey)}
                            aria-label={`Eliminar ${item.productName} del carrito`}
                            className="h-9 w-9 shrink-0 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:hidden"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        {item.optionsLabel && (
                          <p className="mt-2 line-clamp-2 text-xs font-medium leading-5 text-muted-foreground sm:text-sm">
                            {item.optionsLabel}
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <p className="text-lg font-black text-primary">S/ {item.price.toFixed(2)}</p>
                          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-black text-secondary-foreground">
                            Linea S/ {lineTotal.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <div className="col-span-2 flex items-center justify-between gap-3 border-t pt-3 sm:col-span-1 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItem(itemKey)}
                          aria-label={`Eliminar ${item.productName} del carrito`}
                          className="hidden h-10 w-10 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:inline-flex"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>

                        <div className="flex items-center gap-2 rounded-2xl border bg-background p-1 shadow-sm">
                          <Button
                            variant="outline"
                            size="icon-sm"
                            onClick={() => updateQuantity(itemKey, item.quantity - 1)}
                            aria-label={`Disminuir cantidad de ${item.productName}`}
                            className="rounded-xl"
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="w-9 text-center text-sm font-black">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="icon-sm"
                            onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                            aria-label={`Aumentar cantidad de ${item.productName}`}
                            className="rounded-xl"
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
            <Card className="sticky top-24 overflow-hidden rounded-3xl border-primary/20 bg-card shadow-2xl shadow-primary/10">
              <CardHeader className="border-b bg-primary px-5 py-5 text-primary-foreground">
                <CardTitle className="flex items-center justify-between gap-3 text-xl font-black">
                  Resumen de orden
                  <ShoppingCart className="h-5 w-5" />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <div className="rounded-2xl bg-muted/45 p-4">
                  <div className="mb-4 rounded-2xl bg-card p-3 shadow-sm">
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-muted-foreground">Pedido</p>
                    <p className="mt-1 text-3xl font-black text-foreground">{itemCount} items</p>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-muted-foreground">Subtotal</span>
                    <span className="font-black">S/ {total.toFixed(2)}</span>
                  </div>
                  <div className="mt-3 flex justify-between text-sm">
                    <span className="font-medium text-muted-foreground">Envio estimado</span>
                    <span className="font-black">S/ {deliveryFee.toFixed(2)}</span>
                  </div>
                  <div className="mt-4 flex items-end justify-between border-t pt-4 text-xl font-black">
                    <span>Total</span>
                    <span className="text-3xl text-primary">S/ {orderTotal.toFixed(2)}</span>
                  </div>
                </div>
                <Button className="commerce-cta h-12 w-full text-base font-black" size="lg" onClick={() => router.push('/checkout')}>
                  Continuar al pago
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="h-11 w-full rounded-xl font-black" onClick={() => router.push('/menu')}>
                  Seguir comprando
                </Button>
                <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => clearCart()}>
                  Limpiar carrito
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t bg-card/96 p-3 shadow-[0_-14px_34px_rgba(37,19,15,0.16)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-muted-foreground">Total</p>
            <p className="text-2xl font-black leading-none text-primary">S/ {orderTotal.toFixed(2)}</p>
          </div>
          <Button className="commerce-cta h-12 shrink-0 px-5 font-black" onClick={() => router.push('/checkout')}>
            Pagar
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
