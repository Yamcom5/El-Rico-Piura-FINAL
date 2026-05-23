import { SwaggerDoc } from '../swagger-doc'

export const metadata = {
  title: 'API Docs Admin | El Rico Piura',
  description: 'Swagger de endpoints administrativos de El Rico Piura.',
}

export default function AdminApiDocsPage() {
  return (
    <SwaggerDoc
      title="Swagger Admin"
      description="Pruebas de productos, categorias y pedidos administrativos. Usa Authorize con un token admin de Supabase."
      specUrl="/api-docs/admin/openapi.json"
    />
  )
}
