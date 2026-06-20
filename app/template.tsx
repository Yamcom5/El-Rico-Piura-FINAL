'use client'

import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

// Templates remount on every navigation (unlike layout), which gives every /v2 page
// the same soft enter transition without hand-wiring it per page.
export default function V2Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}
