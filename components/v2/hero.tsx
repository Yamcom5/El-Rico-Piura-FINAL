'use client'

import Image from 'next/image'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef, type ReactNode } from 'react'
import { staggerContainer, staggerItem } from '@/lib/v2/motion'

type HeroProps = {
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  cta?: ReactNode
  image: string
  imageAlt: string
}

/** Full-bleed hero with a lightweight scroll parallax + navy overlay, in the El Escondite style. */
export function Hero({ eyebrow, title, subtitle, cta, image, imageAlt }: HeroProps) {
  const sectionRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '20%'])

  return (
    <section ref={sectionRef} className="relative isolate flex min-h-[80vh] items-center overflow-hidden">
      <motion.div style={{ y }} className="absolute inset-0 -z-10">
        <Image src={image} alt={imageAlt} fill priority className="object-cover" sizes="100vw" />
        <div className="absolute inset-0 bg-[var(--brand-deep)] opacity-50" />
      </motion.div>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="relative z-10 mx-auto max-w-3xl px-6 text-center text-white"
      >
        {eyebrow && (
          <motion.p
            variants={staggerItem}
            className="font-display mb-3 text-sm font-bold uppercase tracking-[0.25em] text-[var(--accent)]"
          >
            {eyebrow}
          </motion.p>
        )}
        <motion.h1 variants={staggerItem} className="text-4xl sm:text-5xl md:text-6xl">
          {title}
        </motion.h1>
        {subtitle && (
          <motion.p variants={staggerItem} className="mt-4 text-lg text-white/90">
            {subtitle}
          </motion.p>
        )}
        {cta && <motion.div variants={staggerItem} className="mt-8">{cta}</motion.div>}
      </motion.div>
    </section>
  )
}
