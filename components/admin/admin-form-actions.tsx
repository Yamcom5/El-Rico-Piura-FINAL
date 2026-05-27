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
    <div className="flex gap-2 pt-4">
      <Button onClick={onSave} disabled={saving} className="flex-1 bg-primary hover:bg-primary/90">
        {saving ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {savingLabel}
          </>
        ) : (
          saveLabel
        )}
      </Button>
      <Button onClick={onCancel} variant="outline" className="flex-1" disabled={saving}>
        Cancelar
      </Button>
    </div>
  )
}
