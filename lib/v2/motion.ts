import type { Variants } from 'framer-motion'

/** Shared framer-motion presets for Vmejorada — keep every reveal/entrance animation consistent. */

const easeOut = [0.22, 1, 0.36, 1] as const

/** Fade + rise. Accepts a custom delay via the `custom` prop (see Reveal). */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay, ease: easeOut },
  }),
}

/** Scale + fade, used for cards/icons (mirrors El Escondite's zoomIn entrance). */
export const zoomIn: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  show: (delay = 0) => ({
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, delay, ease: easeOut },
  }),
}

/** Wrap a grid/list with this, then give each child `staggerItem` — children cascade in. */
export const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08 },
  },
}

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: easeOut } },
}

/** Trigger once, slightly before the element reaches the viewport edge. */
export const viewportOnce = { once: true, margin: '-80px' } as const
