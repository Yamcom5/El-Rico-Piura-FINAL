import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface AdminFiltersProps {
  children: ReactNode
  columns?: string
  title?: string
}

export function AdminFilters({ children, columns, title = 'Filtros' }: AdminFiltersProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`grid gap-3 ${columns || 'lg:grid-cols-[1fr_180px]'}`}>
          {children}
        </div>
      </CardContent>
    </Card>
  )
}
