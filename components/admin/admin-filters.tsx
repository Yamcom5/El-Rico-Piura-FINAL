import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface AdminFiltersProps {
  children: ReactNode
  columns?: string
  title?: string
}

export function AdminFilters({ children, columns, title = 'Filtros' }: AdminFiltersProps) {
  return (
    <Card className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <CardHeader className="border-b bg-muted/20 py-4">
        <CardTitle className="text-base font-black">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <div className={`grid gap-3 ${columns || 'lg:grid-cols-[1fr_180px]'}`}>
          {children}
        </div>
      </CardContent>
    </Card>
  )
}
