'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ClientAlert, ClientEmptyState, ClientPageLoader } from '@/components/shop/client-feedback'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useUser } from '@/hooks/use-user'
import { getCustomerAddresses, type CustomerAddress } from '@/lib/addresses'
import { useCart } from '@/lib/cart-context'
import { createClient } from '@/lib/supabase/client'
import { Loader2, MapPin, Plus } from 'lucide-react'

interface PaymentMethod {
  id: string
  name: string
  description: string
}

const DELIVERY_TYPES = [
  {
    id: 'delivery',
    name: 'Delivery',
    description: 'Recibe tu pedido en una dirección guardada',
  },
  {
    id: 'pickup',
    name: 'Recojo en tienda',
    description: 'Pasa por tu pedido cuando esté listo',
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
    name: 'Tarjeta de crédito/débito',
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
      setError('Selecciona una dirección de entrega para continuar.')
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

  if (userLoading || loading) {
    return <ClientPageLoader label="Preparando tu checkout..." />
  }

  return (
    <div className="page-shell max-w-5xl py-10">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Checkout</p>
        <h1 className="text-4xl font-black text-foreground">Finalizar compra</h1>
        <p className="mt-2 text-muted-foreground">
          Revisa la entrega, el pago y el total antes de confirmar tu pedido.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {error && <ClientAlert variant="error">{error}</ClientAlert>}

          <Card className="border-primary/15">
            <CardHeader>
              <CardTitle className="font-black">Tipo de entrega</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup value={selectedDeliveryType} onValueChange={setSelectedDeliveryType}>
                {DELIVERY_TYPES.map((type) => (
                  <div
                    key={type.id}
                    className="mb-3 flex cursor-pointer items-start gap-3 rounded-xl border bg-card/60 p-4 transition last:mb-0 hover:border-primary/30 hover:bg-secondary/40"
                  >
                    <RadioGroupItem value={type.id} id={`delivery-${type.id}`} className="mt-1" />
                    <Label htmlFor={`delivery-${type.id}`} className="flex-1 cursor-pointer">
                      <div className="font-medium text-foreground">{type.name}</div>
                      <div className="text-sm text-muted-foreground">{type.description}</div>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>

          <Card className="border-primary/15">
            <CardHeader>
              <CardTitle className="font-black">Dirección de entrega</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {addressError && <ClientAlert variant="error">{addressError}</ClientAlert>}
              {selectedDeliveryType === 'pickup' ? (
                <ClientAlert variant="info">No necesitas dirección para recojo en tienda.</ClientAlert>
              ) : addresses.length > 0 ? (
                <RadioGroup value={selectedAddress} onValueChange={setSelectedAddress}>
                  {addresses.map((address) => (
                    <div
                      key={address.id}
                      className="flex cursor-pointer items-start gap-3 rounded-xl border bg-card/60 p-4 transition hover:border-primary/30 hover:bg-secondary/40"
                    >
                      <RadioGroupItem value={address.id} id={address.id} className="mt-1" />
                      <Label htmlFor={address.id} className="flex-1 cursor-pointer">
                        <div className="font-medium text-foreground">
                          {address.street} {address.number}
                          {address.apartment && `, Apt. ${address.apartment}`}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {address.district}, {address.city}
                        </div>
                        <div className="text-sm text-muted-foreground">Tel: {address.phone}</div>
                      </Label>
                      {address.is_default && (
                        <span className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground">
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
                  description="Agrega una dirección para poder recibir pedidos por delivery."
                />
              )}
              <Button asChild variant="outline" className="w-full">
                <Link href="/profile/addresses">
                  <Plus className="mr-2 h-4 w-4" />
                  Agregar nueva dirección
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-primary/15">
            <CardHeader>
              <CardTitle className="font-black">Método de pago</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup value={selectedPayment} onValueChange={setSelectedPayment}>
                {PAYMENT_METHODS.map((method) => (
                  <div
                    key={method.id}
                    className="mb-3 flex cursor-pointer items-start gap-3 rounded-xl border bg-card/60 p-4 transition last:mb-0 hover:border-primary/30 hover:bg-secondary/40"
                  >
                    <RadioGroupItem value={method.id} id={method.id} className="mt-1" />
                    <Label htmlFor={method.id} className="flex-1 cursor-pointer">
                      <div className="font-medium text-foreground">{method.name}</div>
                      <div className="text-sm text-muted-foreground">{method.description}</div>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>

          <Card className="border-primary/15">
            <CardHeader>
              <CardTitle className="font-black">Notas del pedido</CardTitle>
              <CardDescription>Instrucciones especiales para tu entrega</CardDescription>
            </CardHeader>
            <CardContent>
              <textarea
                placeholder="Ej: Llamar antes de llegar, dejar en puerta, etc."
                value={orderNotes}
                onChange={(event) => setOrderNotes(event.target.value)}
                className="min-h-24 w-full rounded-xl border bg-card/60 px-3 py-2 text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="sticky top-24 border-primary/20">
            <CardHeader>
              <CardTitle className="text-xl font-black">Resumen del pedido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {items.map((item) => (
                  <div key={item.cartKey || item.productId} className="flex justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">
                      {item.productName} x{item.quantity}
                      {item.optionsLabel && (
                        <span className="block text-xs text-muted-foreground/80">
                          {item.optionsLabel}
                        </span>
                      )}
                    </span>
                    <span className="font-medium">S/. {(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-2 border-t pt-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">S/. {total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Envío:</span>
                  <span className="font-medium">S/. {deliveryFee.toFixed(2)}</span>
                </div>
                {selectedDeliveryType === 'delivery' && selectedAddressData && (
                  <div className="text-xs text-muted-foreground">
                    Zona seleccionada: {selectedAddressData.district}, {selectedAddressData.city}
                  </div>
                )}
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span className="text-primary">S/. {(total + deliveryFee).toFixed(2)}</span>
                </div>
              </div>
              <Button
                className="w-full bg-primary hover:bg-primary/90"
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
                <p className="text-center text-xs text-muted-foreground">
                  Selecciona una dirección para habilitar la confirmación.
                </p>
              )}
              <Button asChild variant="outline" className="w-full">
                <Link href="/cart">Volver al carrito</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
