const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  preparing: 'En preparación',
  in_transit: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
}

export function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status
}

export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white"
      style={{ backgroundColor: `var(--status-${status}, var(--muted))` }}
    >
      {statusLabel(status)}
    </span>
  )
}
