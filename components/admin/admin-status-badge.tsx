import { cn } from '@/lib/utils'

interface AdminStatusBadgeProps {
  active: boolean
  activeLabel?: string
  inactiveLabel?: string
}

export function AdminStatusBadge({
  active,
  activeLabel = 'Activo',
  inactiveLabel = 'Inactivo',
}: AdminStatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-block rounded px-2 py-1 text-xs font-medium',
        active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800',
      )}
    >
      {active ? activeLabel : inactiveLabel}
    </span>
  )
}
