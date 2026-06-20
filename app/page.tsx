import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Clock, MapPin, ShoppingBag, Sparkles, Utensils } from 'lucide-react'
import { Button } from '@/components/ui/button'

const highlights = [
  { icon: Sparkles, label: 'Pescado fresco', detail: 'Platos marinos preparados al momento' },
  { icon: Clock, label: 'Pedido agil', detail: 'Menu claro, extras visibles y carrito rapido' },
  { icon: MapPin, label: 'Piura delivery', detail: 'Atencion local para almuerzo o cena' },
]

const menuSignals = ['Ceviches', 'Arroz y mariscos', 'Chicharrones', 'Bebidas frias']

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f5ead8]">
      <section className="relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_12%,rgba(74,184,166,0.22),transparent_24rem),radial-gradient(circle_at_86%_4%,rgba(255,227,92,0.24),transparent_20rem),linear-gradient(180deg,#fffaf0_0%,#f5ead8_68%,#eef8f5_100%)]" />
        <div className="page-shell relative grid min-h-[92vh] items-center gap-10 py-8 lg:grid-cols-[0.92fr_1.08fr] lg:py-12">
          <div className="space-y-8">
            <Link href="/menu" className="inline-flex items-center gap-3">
              <span className="brand-mark">RP</span>
              <span className="text-lg font-black text-foreground">El Rico Piura</span>
            </Link>

            <div className="max-w-3xl space-y-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#87cfc5]/45 bg-white/[0.82] px-4 py-2 text-sm font-black text-[#0f5f5b] shadow-sm backdrop-blur">
                <Utensils className="h-4 w-4 text-primary" />
                Cevicheria piurana para pedir online
              </p>
              <h1 className="text-5xl font-black leading-[0.93] text-foreground sm:text-6xl lg:text-7xl">
                Frescura marina directo a tu mesa.
              </h1>
              <p className="max-w-2xl text-lg font-semibold leading-8 text-[#68483a]">
                Ceviches, mariscos y platos costeros con imagenes claras, extras visibles y un pedido simple desde el menu hasta el carrito.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-[3.25rem] rounded-2xl bg-[#0f6f68] px-7 text-base font-black text-white shadow-xl shadow-[#0f6f68]/20 hover:bg-[#0b5f59]">
                <Link href="/menu">
                  Ver menu costero
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-[3.25rem] rounded-2xl border-[#d8b993] bg-white/75 px-7 font-black">
                <Link href="/shop">Comprar en shop</Link>
              </Button>
            </div>

            <div className="grid max-w-3xl gap-3 sm:grid-cols-3">
              {highlights.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.label} className="rounded-2xl border border-[#ead2bb] bg-white/[0.78] p-4 shadow-sm backdrop-blur">
                    <Icon className="h-5 w-5 text-[#0f6f68]" />
                    <p className="mt-3 text-sm font-black text-foreground">{item.label}</p>
                    <p className="mt-1 text-xs font-semibold leading-5 text-muted-foreground">{item.detail}</p>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-4 top-8 z-10 hidden rounded-2xl border border-white/50 bg-white/[0.88] px-4 py-3 text-sm font-black text-[#0f6f68] shadow-xl backdrop-blur sm:block">
              Limon, mar y Piura
            </div>
            <div className="absolute -right-2 -top-3 z-10 rounded-full bg-secondary px-4 py-2 text-sm font-black text-secondary-foreground shadow-lg">
              Abierto hoy
            </div>

            <div className="relative overflow-hidden rounded-[2rem] border border-[#ead2bb] bg-white shadow-2xl shadow-[#0f6f68]/20">
              <div className="relative">
                <Image
                  src="/menu/ceviche.png"
                  alt="Ceviche fresco de El Rico Piura"
                  width={980}
                  height={820}
                  priority
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071b1a]/88 via-[#071b1a]/18 to-transparent" />
              </div>

              <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.16] px-3 py-1 text-sm font-black text-yellow-100 backdrop-blur">
                    <Sparkles className="h-4 w-4" />
                    Recomendado de la casa
                  </div>
                  <p className="mt-3 text-3xl font-black leading-tight sm:text-4xl">Ceviche fresco estilo Piura</p>
                  <div className="mt-5 grid gap-2 sm:grid-cols-4">
                    {menuSignals.map((item) => (
                      <span key={item} className="rounded-xl bg-white/[0.13] px-3 py-2 text-center text-xs font-black backdrop-blur">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mx-auto mt-4 grid max-w-xl grid-cols-3 gap-2 rounded-2xl border border-[#ead2bb] bg-white/[0.82] p-2 text-center shadow-sm backdrop-blur">
              <div className="rounded-xl bg-[#e8f7f4] p-3">
                <p className="text-xs font-black uppercase text-[#0f6f68]">Fresco</p>
                <p className="text-sm font-black text-foreground">al momento</p>
              </div>
              <div className="rounded-xl bg-[#fff4cf] p-3">
                <p className="text-xs font-black uppercase text-[#7a5313]">Extras</p>
                <p className="text-sm font-black text-foreground">a tu gusto</p>
              </div>
              <div className="rounded-xl bg-[#fde8e3] p-3">
                <p className="text-xs font-black uppercase text-primary">Carrito</p>
                <p className="text-sm font-black text-foreground">simple</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell pb-14">
        <div className="rounded-[2rem] border border-[#ead2bb] bg-white/[0.82] p-5 shadow-sm backdrop-blur sm:p-7">
          <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.22em] text-primary">Pedido online</p>
              <h2 className="mt-2 text-3xl font-black text-foreground">Elige tu antojo marino y confirma en minutos.</h2>
            </div>
            <Button asChild className="h-12 rounded-2xl bg-primary px-6 font-black text-white hover:bg-primary/90">
              <Link href="/menu">
                Empezar pedido
                <ShoppingBag className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
