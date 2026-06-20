import type { Metadata } from 'next'
import { Montserrat, Source_Sans_3 } from 'next/font/google'
import { CartProviderV2 } from '@/lib/v2/cart-context'
import { SiteChrome } from '@/components/v2/site-chrome'
import './v2-theme.css'

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-montserrat',
})

const sourceSans = Source_Sans_3({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-source-sans',
})

export const metadata: Metadata = {
  title: 'El Rico Piura | Vista previa',
  description: 'Nueva experiencia de pedidos de El Rico Piura — en construcción.',
}

// Nested layout: app/layout.tsx already owns <html>/<body>. This only scopes
// fonts + design tokens (see v2-theme.css) to everything under /v2.
export default function V2Layout({ children }: { children: React.ReactNode }) {
  return (
    <div id="v2-root" className={`v2-scope ${montserrat.variable} ${sourceSans.variable}`}>
      <CartProviderV2>
        <SiteChrome>{children}</SiteChrome>
      </CartProviderV2>
    </div>
  )
}
