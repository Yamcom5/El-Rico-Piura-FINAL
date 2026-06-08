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
        'inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold',
        active
          ? 'border-green-200 bg-green-50 text-green-800'
          : 'border-red-200 bg-red-50 text-red-800',
      )}
    >
      {active ? activeLabel : inactiveLabel}
    </span>
  )
}
