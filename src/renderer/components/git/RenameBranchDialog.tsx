import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ACCENT_BUTTON, BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'

interface RenameBranchDialogProps {
  open: boolean
  currentName: string
  onConfirm: (oldName: string, newName: string) => void
  onClose: () => void
}

export function RenameBranchDialog({ open, currentName, onConfirm, onClose }: RenameBranchDialogProps) {
  const [name, setName] = useState(currentName)
  useEffect(() => { if (open) setName(currentName) }, [open, currentName])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || trimmed === currentName) return
    onConfirm(currentName, trimmed)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="sm:max-w-[360px]">
        <DialogHeader>
          <DialogTitle>Rename branch</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">New name</span>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${TEXT_FIELD} font-mono`}
            />
          </label>
          <DialogFooter>
            <button type="button" onClick={onClose} className={BUTTON}>Cancel</button>
            <button
              type="submit"
              disabled={!name.trim() || name.trim() === currentName}
              className={ACCENT_BUTTON}
            >
              Rename
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
