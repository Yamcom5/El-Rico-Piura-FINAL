'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ClientAlert, ClientEmptyState, ClientPageLoader } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useUser } from '@/hooks/use-user'
import { getCustomerAddresses, type CustomerAddress } from '@/lib/addresses'
import { useCart } from '@/lib/cart-context'
import { createClient } from '@/lib/supabase/client'
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Plus,
  ReceiptText,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react'

interface PaymentMethod {
  id: string
  name: string
  description: string
}

const DELIVERY_TYPES = [
  {
    id: 'delivery',
    name: 'Delivery',
    description: 'Recibe tu pedido en una direccion guardada',
  },
  {
    id: 'pickup',
    name: 'Recojo en tienda',
    description: 'Pasa por tu pedido cuando este listo',
  },
]

const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'cash',
    name: 'Pago en efectivo',
    description: 'Paga cuando recibas tu pedido',
  },
  {
    id: 'card',
    name: 'Tarjeta de credito/debito',
    description: 'Visa, Mastercard, American Express',
  },
  {
    id: 'transfer',
    name: 'Transferencia bancaria',
    description: 'Transferencia a nuestra cuenta',
  },
]

export default function CheckoutPage() {
  const router = useRouter()
  const { items, total, clearCart } = useCart()
  const { user, loading: userLoading } = useUser()

  const [addresses, setAddresses] = useState<CustomerAddress[]>([])
  const [selectedDeliveryType, setSelectedDeliveryType] = useState('delivery')
  const [selectedAddress, setSelectedAddress] = useState<string>('')
  const [selectedPayment, setSelectedPayment] = useState('cash')
  const [orderNotes, setOrderNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [addressError, setAddressError] = useState('')

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/login')
      return
    }

    if (user && items.length === 0) {
      router.push('/cart')
      return
    }

    if (user) {
      loadAddresses(user.id)
    }
  }, [user, userLoading, items, router])

  const loadAddresses = async (userId: string) => {
    setAddressError('')

    try {
      const supabase = createClient()
      const data = await getCustomerAddresses(supabase, userId)
      setAddresses(data || [])

      const defaultAddr = data?.find((address) => address.is_default)
      if (defaultAddr) {
        setSelectedAddress(defaultAddr.id)
      } else if (data && data.length > 0) {
        setSelectedAddress(data[0].id)
      }
    } catch (error) {
      console.error('Error loading addresses:', error)
      setAddressError('No se pudieron cargar tus direcciones guardadas.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitOrder = async () => {
    setError('')

    if (!user) {
      router.push('/login')
      return
    }

    if (selectedDeliveryType === 'delivery' && !selectedAddress) {
      setError('Selecciona una direccion de entrega para continuar.')
      return
    }

    setSubmitting(true)

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          addressId: selectedAddress,
          deliveryType: selectedDeliveryType,
          paymentMethod: selectedPayment,
          notes: orderNotes,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            optionsLabel: item.optionsLabel,
            extras: item.extras || [],
          })),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error ?? 'Error al crear el pedido.')
      }

      clearCart()
      router.push(`/order-success/${result.orderId}`)
    } catch (error) {
      console.error('Error creating order:', error)
      setError(
        error instanceof Error
          ? error.message
          : 'Error al crear el pedido. Por favor intenta nuevamente.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const deliveryFee = selectedDeliveryType === 'pickup' ? 0 : 5
  const selectedAddressData = addresses.find((address) => address.id === selectedAddress)
  const canConfirm = !submitting && (selectedDeliveryType === 'pickup' || Boolean(selectedAddress))
  const orderTotal = total + deliveryFee

  if (userLoading || loading) {
    return <ClientPageLoader label="Preparando tu checkout..." />
  }

  return (
    <div className="menu-stage min-h-screen pb-28 lg:pb-10">
      <div className="page-shell max-w-6xl py-5 sm:py-8">
        <div className="menu-hero-card mb-6 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/10 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-primary">
                <ReceiptText className="h-4 w-4" />
                Checkout
              </div>
              <h1 className="mt-3 text-4xl font-black uppercase leading-none text-foreground sm:text-5xl">
                Finalizar compra
              </h1>
              <p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-muted-foreground sm:text-base">
                Revisa entrega, direccion, pago y total antes de confirmar tu pedido.
              </p>
            </div>
            <Button variant="outline" asChild className="h-11 rounded-xl font-black">
              <Link href="/cart">
                <ArrowLeft className="h-4 w-4" />
                Volver al carrito
              </Link>
            </Button>
          </div>
          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            {['Carrito', 'Entrega', 'Pago'].map((step, index) => (
              <div
                key={step}
                className={`flex min-h-11 items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-black ${
                  index === 0
                    ? 'border-accent bg-accent text-accent-foreground'
                    : index === 1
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
          <div className="space-y-4">
            {error && <ClientAlert variant="error">{error}</ClientAlert>}

            <Card className="overflow-hidden rounded-3xl border-primary/15 bg-card shadow-sm">
              <CardHeader className="border-b bg-card px-5 py-4">
                <CardTitle className="flex items-center gap-2 font-black">
                  <Truck className="h-5 w-5 text-primary" />
                  Tipo de entrega
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5">
                <RadioGroup value={selectedDeliveryType} onValueChange={setSelectedDeliveryType} className="grid gap-3 sm:grid-cols-2">
                  {DELIVERY_TYPES.map((type) => (
                    <div
                      key={type.id}
                      className={`flex min-h-28 cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                        selectedDeliveryType === type.id
                          ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
                          : 'border-border bg-background hover:border-primary/35 hover:bg-secondary/30'
                      }`}
                    >
                      <RadioGroupItem value={type.id} id={`delivery-${type.id}`} className="mt-1" />
                      <Label htmlFor={`delivery-${type.id}`} className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-2 font-black text-foreground">
                          {type.id === 'delivery' ? <Truck className="h-4 w-4 text-primary" /> : <Store className="h-4 w-4 text-primary" />}
                          {type.name}
                        </div>
                        <div className="mt-1 text-sm font-medium leading-6 text-muted-foreground">{type.description}</div>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-3xl border-primary/15 bg-card shadow-sm">
              <CardHeader className="border-b bg-card px-5 py-4">
                <CardTitle className="flex items-center gap-2 font-black">
                  <MapPin className="h-5 w-5 text-primary" />
                  Direccion de entrega
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-4 sm:p-5">
                {addressError && <ClientAlert variant="error">{addressError}</ClientAlert>}
                {selectedDeliveryType === 'pickup' ? (
                  <ClientAlert variant="info">No necesitas direccion para recojo en tienda.</ClientAlert>
                ) : addresses.length > 0 ? (
                  <RadioGroup value={selectedAddress} onValueChange={setSelectedAddress} className="space-y-3">
                    {addresses.map((address) => (
                      <div
                        key={address.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                          selectedAddress === address.id
                            ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
                            : 'border-border bg-background hover:border-primary/35 hover:bg-secondary/30'
                        }`}
                      >
                        <RadioGroupItem value={address.id} id={address.id} className="mt-1" />
                        <Label htmlFor={address.id} className="flex-1 cursor-pointer">
                          <div className="font-black text-foreground">
                            {address.street} {address.number}
                            {address.apartment && `, Apt. ${address.apartment}`}
                          </div>
                          <div className="mt-1 text-sm font-medium text-muted-foreground">
                            {address.district}, {address.city}
                          </div>
                          <div className="text-sm font-medium text-muted-foreground">Tel: {address.phone}</div>
                        </Label>
                        {address.is_default && (
                          <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-black text-primary-foreground">
                            Predeterminada
                          </span>
                        )}
                      </div>
                    ))}
                  </RadioGroup>
                ) : (
                  <ClientEmptyState
                    icon={<MapPin />}
                    title="No tienes direcciones guardadas"
                    description="Agrega una direccion para poder recibir pedidos por delivery."
                  />
                )}
                <Button asChild variant="outline" className="h-11 w-full rounded-xl font-black">
                  <Link href="/profile/addresses">
                    <Plus className="mr-2 h-4 w-4" />
                    Agregar nueva direccion
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-3xl border-primary/15 bg-card shadow-sm">
              <CardHeader className="border-b bg-card px-5 py-4">
                <CardTitle className="flex items-center gap-2 font-black">
                  <CreditCard className="h-5 w-5 text-primary" />
                  Metodo de pago
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5">
                <RadioGroup value={selectedPayment} onValueChange={setSelectedPayment} className="space-y-3">
                  {PAYMENT_METHODS.map((method) => (
                    <div
                      key={method.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                        selectedPayment === method.id
                          ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
                          : 'border-border bg-background hover:border-primary/35 hover:bg-secondary/30'
                      }`}
                    >
                      <RadioGroupItem value={method.id} id={method.id} className="mt-1" />
                      <Label htmlFor={method.id} className="flex-1 cursor-pointer">
                        <div className="font-black text-foreground">{method.name}</div>
                        <div className="mt-1 text-sm font-medium leading-6 text-muted-foreground">{method.description}</div>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>

            <Card className="overflow-hidden rounded-3xl border-primary/15 bg-card shadow-sm">
              <CardHeader className="border-b bg-card px-5 py-4">
                <CardTitle className="font-black">Notas del pedido</CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5">
                <textarea
                  placeholder="Ej: Llamar antes de llegar, dejar en puerta, etc."
                  value={orderNotes}
                  onChange={(event) => setOrderNotes(event.target.value)}
                  className="min-h-28 w-full rounded-2xl border bg-background px-4 py-3 text-sm font-medium text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="sticky top-24 overflow-hidden rounded-3xl border-primary/20 bg-card shadow-2xl shadow-primary/10">
              <CardHeader className="border-b bg-primary px-5 py-5 text-primary-foreground">
                <CardTitle className="flex items-center justify-between gap-3 text-xl font-black">
                  Resumen del pedido
                  <ReceiptText className="h-5 w-5" />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={item.cartKey || item.productId} className="rounded-2xl border bg-background p-3 text-sm">
                      <div className="flex justify-between gap-3">
                        <span className="font-black text-foreground">
                          {item.productName} x{item.quantity}
                        </span>
                        <span className="shrink-0 font-black text-primary">S/ {(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                      {item.optionsLabel && (
                        <span className="mt-1 block line-clamp-2 text-xs font-medium leading-5 text-muted-foreground">
                          {item.optionsLabel}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                <div className="space-y-3 rounded-2xl bg-muted/45 p-4">
                  <div className="flex justify-between">
                    <span className="font-medium text-muted-foreground">Subtotal</span>
                    <span className="font-black">S/ {total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-muted-foreground">Envio</span>
                    <span className="font-black">S/ {deliveryFee.toFixed(2)}</span>
                  </div>
                  {selectedDeliveryType === 'delivery' && selectedAddressData && (
                    <div className="rounded-xl bg-card px-3 py-2 text-xs font-medium text-muted-foreground">
                      Zona seleccionada: {selectedAddressData.district}, {selectedAddressData.city}
                    </div>
                  )}
                  <div className="flex items-end justify-between border-t pt-4 text-xl font-black">
                    <span>Total</span>
                    <span className="text-3xl text-primary">S/ {orderTotal.toFixed(2)}</span>
                  </div>
                </div>
                <Button
                  className="commerce-cta h-12 w-full text-base font-black"
                  size="lg"
                  onClick={handleSubmitOrder}
                  disabled={!canConfirm}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Procesando...
                    </>
                  ) : (
                    'Confirmar pedido'
                  )}
                </Button>
                {selectedDeliveryType === 'delivery' && !selectedAddress && (
                  <p className="rounded-xl bg-muted px-3 py-2 text-center text-xs font-medium text-muted-foreground">
                    Selecciona una direccion para habilitar la confirmacion.
                  </p>
                )}
                <Button asChild variant="outline" className="h-11 w-full rounded-xl font-black">
                  <Link href="/cart">Volver al carrito</Link>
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
          <Button className="commerce-cta h-12 shrink-0 px-5 font-black" onClick={handleSubmitOrder} disabled={!canConfirm}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
            Confirmar
          </Button>
        </div>
      </div>
    </div>
  )
}
