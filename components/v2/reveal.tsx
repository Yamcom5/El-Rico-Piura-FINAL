'use client'

import { motion, type Variants } from 'framer-motion'
import type { ReactNode } from 'react'
import { fadeUp, viewportOnce } from '@/lib/v2/motion'

type RevealProps = {
  children: ReactNode
  variant?: Variants
  delay?: number
  className?: string
}

/** Fades/rises an element into view once, the first time it enters the viewport. */
export function Reveal({ children, variant = fadeUp, delay = 0, className }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={viewportOnce}
      variants={variant}
      custom={delay}
    >
      {children}
    </motion.div>
  )
}
