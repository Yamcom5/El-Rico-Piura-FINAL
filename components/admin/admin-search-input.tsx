import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

interface AdminSearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
  'aria-label': string
}

export function AdminSearchInput({
  value,
  onChange,
  placeholder,
  'aria-label': ariaLabel,
}: AdminSearchInputProps) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-11 rounded-xl bg-background pl-9 font-semibold shadow-xs"
        aria-label={ariaLabel}
      />
    </div>
  )
}
