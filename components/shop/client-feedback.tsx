import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { AlertCircle, Loader2 } from 'lucide-react'

interface ClientPageLoaderProps {
  label?: string
}

interface ClientAlertProps {
  children: ReactNode
  variant?: 'error' | 'success' | 'info'
}

interface ClientEmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  actionHref?: string
}

const alertStyles = {
  error: 'border-destructive/30 bg-destructive/10 text-destructive',
  success: 'border-green-200 bg-green-50 text-green-800',
  info: 'border-primary/20 bg-primary/10 text-foreground',
}

export function ClientPageLoader({ label = 'Cargando información...' }: ClientPageLoaderProps) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  )
}

export function ClientAlert({ children, variant = 'info' }: ClientAlertProps) {
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${alertStyles[variant]}`}>
      {children}
    </div>
  )
}

export function ClientEmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
}: ClientEmptyStateProps) {
  const action =
    actionLabel && (onAction || actionHref) ? (
      <Button asChild={Boolean(actionHref)} onClick={onAction} className="bg-primary hover:bg-primary/90">
        {actionHref ? <a href={actionHref}>{actionLabel}</a> : actionLabel}
      </Button>
    ) : null

  return (
    <Empty className="border py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon || <AlertCircle />}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  )
}
