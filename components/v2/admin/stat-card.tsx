import type { LucideIcon } from 'lucide-react'

type StatCardProps = {
  label: string
  value: string | number
  detail?: string
  icon: LucideIcon
}

export function StatCard({ label, value, detail, icon: Icon }: StatCardProps) {
  return (
    <div className="rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{label}</p>
          <p className="mt-2 text-3xl font-bold text-[var(--ink)]">{value}</p>
          {detail && <p className="mt-1 text-xs text-[var(--muted)]">{detail}</p>}
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-v2)] bg-[var(--surface-2)] text-[var(--brand)]">
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </div>
  )
}
