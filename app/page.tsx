import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Clock, ShieldCheck, ShoppingBag, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function Home() {
  return (
    <main className="min-h-screen menu-texture">
      <section className="page-shell grid min-h-[92vh] items-center gap-10 py-10 lg:grid-cols-[1fr_0.92fr] lg:py-14">
        <div className="space-y-8">
          <Link href="/shop" className="inline-flex items-center gap-3">
            <span className="brand-mark">RP</span>
            <span className="text-lg font-black text-foreground">El Rico Piura</span>
          </Link>

          <div className="max-w-2xl space-y-5">
            <p className="inline-flex rounded-full border bg-card/80 px-4 py-2 text-sm font-semibold text-muted-foreground shadow-sm">
              Cocina peruana con sabor piurano
            </p>
            <h1 className="text-5xl font-black leading-[0.98] text-foreground sm:text-6xl lg:text-7xl">
              Platos frescos para pedir sin complicarte.
            </h1>
            <p className="max-w-xl text-lg leading-8 text-muted-foreground">
              Explora el catálogo, personaliza tus platos y recibe tu pedido con una experiencia rápida, limpia y segura.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/shop">
                Ver menú
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/login?redirect=admin">Entrar como admin</Link>
            </Button>
          </div>

          <div className="grid max-w-2xl gap-3 sm:grid-cols-3">
            {[
              { icon: ShoppingBag, label: 'Catalogo ordenado' },
              { icon: Clock, label: 'Pedido rapido' },
              { icon: ShieldCheck, label: 'Sesion segura' },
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
          <div className="relative overflow-hidden rounded-2xl border bg-card shadow-2xl shadow-primary/15">
            <Image
              src="/menu/ceviche.png"
              alt="Ceviche de El Rico Piura"
              width={900}
              height={760}
              priority
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-6 text-white">
              <div className="flex items-center gap-2 text-sm font-semibold text-cyan-100">
                <Sparkles className="h-4 w-4" />
                Recomendado de la casa
              </div>
              <p className="mt-2 text-2xl font-black">Ceviche fresco estilo Piura</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
