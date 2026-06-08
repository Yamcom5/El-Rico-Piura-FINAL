import { cn } from '@/lib/utils'

interface AdminStatusMessageProps {
  error?: string
  message?: string
  className?: string
}

export function AdminStatusMessage({ error, message, className }: AdminStatusMessageProps) {
  const text = error || message

  if (!text) return null

  return (
    <div
      className={cn(
        'rounded-xl border px-4 py-3 text-sm font-medium shadow-sm',
        error
          ? 'border-destructive/30 bg-destructive/10 text-destructive'
          : 'border-green-200 bg-green-50 text-green-800',
        className,
      )}
    >
      {text}
    </div>
  )
}
