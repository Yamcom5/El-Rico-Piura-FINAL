import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Clock, MapPin, ShoppingBag, Sparkles, Utensils } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function Home() {
  return (
    <main className="min-h-screen menu-texture">
      <section className="page-shell grid min-h-[92vh] items-center gap-10 py-8 lg:grid-cols-[1fr_0.92fr] lg:py-12">
        <div className="space-y-8">
          <Link href="/shop" className="inline-flex items-center gap-3">
            <span className="brand-mark">RP</span>
            <span className="text-lg font-black text-foreground">El Rico Piura</span>
          </Link>

          <div className="max-w-2xl space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full border bg-card/90 px-4 py-2 text-sm font-semibold text-muted-foreground shadow-sm">
              <Utensils className="h-4 w-4 text-primary" />
              Cocina peruana lista para pedir
            </p>
            <h1 className="text-5xl font-black leading-[0.96] text-foreground sm:text-6xl lg:text-7xl">
              Tu antojo piurano va directo al carrito.
            </h1>
            <p className="max-w-xl text-lg leading-8 text-muted-foreground">
              Ceviches, combos y platos criollos con fotos claras, extras visibles y un flujo de compra rapido desde el menu hasta el checkout.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="commerce-cta h-12 px-7 text-base">
              <Link href="/shop">
                Ver menu y pedir
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-12 px-7">
              <Link href="/login?redirect=admin">Entrar como admin</Link>
            </Button>
          </div>

          <div className="grid max-w-2xl gap-3 sm:grid-cols-3">
            {[
              { icon: ShoppingBag, label: 'Menu con extras' },
              { icon: Clock, label: 'Pedido rapido' },
              { icon: MapPin, label: 'Delivery local' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.label} className="soft-panel flex items-center gap-3 px-4 py-3">
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="text-sm font-semibold text-foreground">{item.label}</span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative">
          <div className="absolute -right-3 -top-3 z-10 hidden rounded-xl bg-secondary px-4 py-3 text-sm font-black text-secondary-foreground shadow-lg sm:block">
            Abierto hoy
          </div>
          <div className="relative overflow-hidden rounded-2xl border bg-card shadow-2xl shadow-primary/15">
            <Image
              src="/menu/ceviche.png"
              alt="Ceviche de El Rico Piura"
              width={900}
              height={760}
              priority
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-6 text-white">
              <div className="flex items-center gap-2 text-sm font-semibold text-yellow-100">
                <Sparkles className="h-4 w-4" />
                Recomendado de la casa
              </div>
              <p className="mt-2 text-2xl font-black">Ceviche fresco estilo Piura</p>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-white/12 p-3 backdrop-blur">
                <span className="text-sm font-semibold text-white/90">Revisa sabores y extras</span>
                <span className="rounded-lg bg-white px-3 py-1 text-sm font-black text-zinc-950">desde S/ 24</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
