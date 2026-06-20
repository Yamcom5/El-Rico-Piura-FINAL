import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface AdminFormActionsProps {
  saving: boolean
  onSave: () => void
  onCancel: () => void
  saveLabel?: string
  savingLabel?: string
}

export function AdminFormActions({
  saving,
  onSave,
  onCancel,
  saveLabel = 'Guardar',
  savingLabel = 'Guardando...',
}: AdminFormActionsProps) {
  return (
    <div className="grid gap-3 border-t pt-5 sm:grid-cols-[1fr_auto]">
      <Button onClick={onSave} disabled={saving} className="min-h-11 rounded-xl bg-primary font-black shadow-sm hover:bg-primary/90">
        {saving ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {savingLabel}
          </>
        ) : (
          saveLabel
        )}
      </Button>
      <Button onClick={onCancel} variant="outline" className="min-h-11 rounded-xl px-6 font-black" disabled={saving}>
        Cancelar
      </Button>
    </div>
  )
}
