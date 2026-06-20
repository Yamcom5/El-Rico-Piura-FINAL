import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getCatalog } from '@/lib/v2/catalog'
import { Hero } from '@/components/v2/hero'
import { SectionHeading } from '@/components/v2/section-heading'
import { TrustBadges } from '@/components/v2/trust-badges'
import { PopularCarousel } from '@/components/v2/popular-carousel'
import { Button } from '@/components/v2/ui/button'

export default async function V2HomePage() {
  const supabase = await createClient()
  const { products } = await getCatalog(supabase)

  // No real "most ordered" metric exists yet, so this is an honest "featured" pick
  // (discounted first) rather than a fabricated popularity claim.
  const featured = [...products].sort((a, b) => (b.discount_percent || 0) - (a.discount_percent || 0)).slice(0, 8)

  return (
    <main>
      <Hero
        eyebrow="El Rico Piura"
        title="Sabor de Piura, directo a tu puerta"
        subtitle="Pide en línea y recibe la auténtica cocina piurana, lista en minutos."
        image="/menu/ceviche.png"
        imageAlt="Ceviche de El Rico Piura"
        cta={
          <Button asChild size="lg">
            <Link href="/v2/menu">Ver el menú</Link>
          </Button>
        }
      />

      <section className="px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <TrustBadges />
        </div>
      </section>

      {featured.length > 0 && (
        <section className="bg-[var(--surface-2)] px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <SectionHeading eyebrow="Carta" title="Platos destacados" align="left" className="mb-8" />
            <PopularCarousel products={featured} />
          </div>
        </section>
      )}

      <section className="px-4 py-16 text-center sm:px-6">
        <SectionHeading
          title="¿Listo para pedir?"
          subtitle="Explora la carta completa, elige tus extras favoritos y haz tu pedido en minutos."
        />
        <div className="mt-6">
          <Button asChild size="lg">
            <Link href="/v2/menu">Ver el menú completo</Link>
          </Button>
        </div>
      </section>
    </main>
  )
}
