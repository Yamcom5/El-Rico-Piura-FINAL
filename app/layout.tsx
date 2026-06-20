import type { Metadata, Viewport } from 'next'
import { Montserrat, Source_Sans_3 } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { CartProviderV2 } from '@/lib/v2/cart-context'
import { SiteChrome } from '@/components/v2/site-chrome'
import './globals.css'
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
  title: 'El Rico Piura - Delivery de Comida Peruana',
  description: 'Disfruta de auténtica gastronomía peruana con El Rico Piura. Compra online y recibe en tu puerta.',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#1e4370',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${montserrat.variable} ${sourceSans.variable} antialiased`}>
        <div id="v2-root" className="v2-scope">
          <CartProviderV2>
            <SiteChrome>{children}</SiteChrome>
          </CartProviderV2>
        </div>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
