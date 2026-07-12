import Image from 'next/image'
import type { ReactNode } from 'react'

type HeroProps = {
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  cta?: ReactNode
  image: string
  imageAlt: string
}

/** Full-bleed hero with a static optimized image so the home LCP stays light. */
export function Hero({ eyebrow, title, subtitle, cta, image, imageAlt }: HeroProps) {
  return (
    <section className="relative isolate flex min-h-[80vh] items-center overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Image
          src={image}
          alt={imageAlt}
          fill
          priority
          quality={72}
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-[var(--brand-deep)] opacity-50" />
      </div>

      <div className="relative z-10 mx-auto max-w-3xl px-6 text-center text-white">
        {eyebrow && (
          <p className="font-display mb-3 text-sm font-bold uppercase tracking-[0.25em] text-[var(--accent)]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-4xl sm:text-5xl md:text-6xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 text-lg text-white/90">
            {subtitle}
          </p>
        )}
        {cta && <div className="mt-8">{cta}</div>}
      </div>
    </section>
  )
}
