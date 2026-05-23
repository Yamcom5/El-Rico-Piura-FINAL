import { SwaggerDoc } from '../swagger-doc'

export const metadata = {
  title: 'API Docs Cliente | El Rico Piura',
  description: 'Swagger de endpoints cliente de El Rico Piura.',
}

export default function ClientApiDocsPage() {
  return (
    <SwaggerDoc
      title="Swagger Cliente"
      description="Pruebas del flujo cliente disponible por API interna. Usa Authorize con un token cliente de Supabase."
      specUrl="/api-docs/client/openapi.json"
    />
  )
}
