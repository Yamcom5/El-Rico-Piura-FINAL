import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'

interface AdminEmptyStateProps {
  title: string
  description?: string
}

export function AdminEmptyState({ title, description }: AdminEmptyStateProps) {
  return (
    <Empty className="rounded-2xl border border-dashed bg-muted/20 py-10">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
    </Empty>
  )
}
