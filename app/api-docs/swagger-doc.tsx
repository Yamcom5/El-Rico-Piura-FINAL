import Link from 'next/link'
import Script from 'next/script'

interface SwaggerDocProps {
  description: string
  specUrl: string
  title: string
}

const docs = [
  { href: '/api-docs', label: 'Todos' },
  { href: '/api-docs/client', label: 'Cliente' },
  { href: '/api-docs/admin', label: 'Admin' },
  { href: '/api-docs/security', label: 'Seguridad' },
]

export function SwaggerDoc({ description, specUrl, title }: SwaggerDocProps) {
  const scriptId = `swagger-ui-init-${specUrl.replace(/[^a-z0-9]/gi, '-')}`

  return (
    <main className="min-h-screen bg-[#f6f1e8] text-[#1f1a15]">
      <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
      <section className="border-b border-[#2c2117]/15 bg-[#23180f] px-4 py-5 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#f4b84a]">
              El Rico Piura
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-normal md:text-3xl">{title}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#f8ead3]">{description}</p>
          </div>
          <nav className="flex flex-wrap gap-2">
            {docs.map((doc) => (
              <Link
                key={doc.href}
                href={doc.href}
                className="rounded-md border border-white/20 px-3 py-2 text-sm font-medium text-white transition hover:border-[#f4b84a] hover:bg-[#f4b84a] hover:text-[#23180f]"
              >
                {doc.label}
              </Link>
            ))}
          </nav>
        </div>
      </section>
      <div className="mx-auto max-w-7xl bg-white">
        <div id="swagger-ui" />
      </div>
      <Script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js" strategy="afterInteractive" />
      <Script id={scriptId} strategy="afterInteractive">
        {`
          (function initSwagger() {
            if (!window.SwaggerUIBundle) {
              window.setTimeout(initSwagger, 100);
              return;
            }

            window.SwaggerUIBundle({
              url: '${specUrl}',
              dom_id: '#swagger-ui',
              deepLinking: true,
              persistAuthorization: true,
              displayRequestDuration: true,
              docExpansion: 'list',
              defaultModelsExpandDepth: 1,
            });
          })();
        `}
      </Script>
    </main>
  )
}
