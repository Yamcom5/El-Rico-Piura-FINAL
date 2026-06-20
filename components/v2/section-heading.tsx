import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Reveal } from '@/components/v2/reveal'

type SectionHeadingProps = {
  eyebrow?: string
  title: ReactNode
  subtitle?: string
  align?: 'left' | 'center'
  className?: string
}

/** Eyebrow + uppercase Montserrat title — the recurring section header pattern from El Escondite. */
export function SectionHeading({ eyebrow, title, subtitle, align = 'center', className }: SectionHeadingProps) {
  return (
    <Reveal className={cn(align === 'center' ? 'text-center' : 'text-left', className)}>
      {eyebrow && (
        <p className="font-display mb-2 text-xs font-bold uppercase tracking-[0.3em] text-[var(--brand)]">
          {eyebrow}
        </p>
      )}
      <h2 className="text-3xl text-[var(--ink)] sm:text-4xl">{title}</h2>
      {subtitle && (
        <p
          className={cn(
            'mt-3 text-[var(--muted)]',
            align === 'center' && 'mx-auto max-w-2xl',
          )}
        >
          {subtitle}
        </p>
      )}
    </Reveal>
  )
}
