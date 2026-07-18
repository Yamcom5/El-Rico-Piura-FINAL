// Dev-only: React's dev-mode error/stack instrumentation calls eval(). Without 'unsafe-eval'
// here, that call itself throws and swallows the real error, leaving a blank page. Production
// CSP stays strict (no unsafe-eval) since React never uses eval() in production builds.
const isDev = process.env.NODE_ENV !== 'production'
const scriptSrc = `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://unpkg.com https://challenges.cloudflare.com https://maps.googleapis.com https://maps.gstatic.com https://checkout.culqi.com`

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              `default-src 'self'; ${scriptSrc}; style-src 'self' 'unsafe-inline' https://unpkg.com; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self' https://*.supabase.co https://vitals.vercel-insights.com https://challenges.cloudflare.com https://maps.googleapis.com https://maps.gstatic.com https://api.culqi.com https://secure.culqi.com https://checkout.culqi.com; frame-src https://challenges.cloudflare.com https://checkout.culqi.com https://secure.culqi.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests`,
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://checkout.culqi.com")',
          },
        ],
      },
    ]
  },
}

export default nextConfig
