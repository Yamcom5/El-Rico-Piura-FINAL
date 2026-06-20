import type { ReactNode } from 'react'

interface AdminPageHeaderProps {
  title: string
  description?: string
  action?: ReactNode
}

export function AdminPageHeader({ title, description, action }: AdminPageHeaderProps) {
  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-sm">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.24em] text-primary">Administracion</p>
          <h1 className="mt-2 text-3xl font-black tracking-normal text-foreground">{title}</h1>
          {description && (
            <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-muted-foreground">
              {description}
            </p>
          )}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
      </div>
    </div>
  )
}
