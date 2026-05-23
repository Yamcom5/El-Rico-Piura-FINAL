import { SwaggerDoc } from './swagger-doc'

export const metadata = {
  title: 'API Docs | El Rico Piura',
  description: 'Documentacion Swagger de los endpoints de El Rico Piura.',
}

export default function ApiDocsPage() {
  return (
    <SwaggerDoc
      title="Swagger General"
      description="Vista completa para probar endpoints cliente y administracion desde una sola pagina."
      specUrl="/api-docs/openapi.json"
    />
  )
}
