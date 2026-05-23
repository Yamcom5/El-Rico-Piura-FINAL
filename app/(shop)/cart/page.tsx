'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function CartPage() {
  const { items, removeItem, updateQuantity, clearCart, total } = useCart()
  const router = useRouter()

  if (items.length === 0) {
    return (
      <div className="page-shell py-20">
        <div className="soft-panel mx-auto max-w-xl space-y-6 p-10 text-center">
          <ShoppingCart className="mx-auto h-16 w-16 text-primary" />
          <h2 className="text-3xl font-black text-foreground">Tu carrito esta vacio</h2>
          <p className="text-lg text-muted-foreground">Agrega algunos productos deliciosos para comenzar</p>
          <Button asChild size="lg">
            <Link href="/shop">Continuar comprando</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="page-shell py-10">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Pedido</p>
        <h1 className="text-4xl font-black text-foreground">Tu carrito</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => {
            const itemKey = item.cartKey || item.productId

            return (
              <Card key={itemKey} className="overflow-hidden">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex gap-4">
                    <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-xl bg-muted">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.productName} className="h-full w-full object-cover" />
                      ) : null}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 font-black text-foreground">{item.productName}</h3>
                      {item.optionsLabel && (
                        <p className="mt-1 text-sm text-muted-foreground">{item.optionsLabel}</p>
                      )}
                      <p className="mt-2 text-lg font-black text-primary">S/. {item.price.toFixed(2)}</p>
                    </div>

                    <div className="flex flex-col items-end justify-between">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(itemKey)}
                        aria-label={`Eliminar ${item.productName} del carrito`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>

                      <div className="flex items-center gap-2 rounded-full border bg-card p-1">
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
          <Card className="sticky top-24 border-primary/20">
            <CardHeader>
              <CardTitle className="text-xl font-black">Resumen de orden</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-semibold">S/. {total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Envío:</span>
                  <span className="font-semibold">S/. 5.00</span>
                </div>
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between text-lg font-black">
                  <span>Total:</span>
                  <span className="text-primary">S/. {(total + 5).toFixed(2)}</span>
                </div>
              </div>
              <Button className="w-full" size="lg" onClick={() => router.push('/checkout')}>
                Continuar al pago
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
