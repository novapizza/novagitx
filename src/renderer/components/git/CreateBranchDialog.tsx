import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { ACCENT_BUTTON, BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'

interface CreateBranchDialogProps {
  open: boolean
  fromBranch: string
  onConfirm: (name: string, from: string) => void
  onClose: () => void
}

export function CreateBranchDialog({ open, fromBranch, onConfirm, onClose }: CreateBranchDialogProps) {
  const [name, setName] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onConfirm(trimmed, fromBranch)
    setName('')
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setName(''); onClose() } }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>New branch</DialogTitle>
          <DialogDescription>
            From <span className="font-mono font-medium text-fg">{fromBranch}</span>
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Branch name"
            aria-label="Branch name"
            className={`${TEXT_FIELD} font-mono`}
          />
          <DialogFooter>
            <button type="button" onClick={() => { setName(''); onClose() }} className={BUTTON}>
              Cancel
            </button>
            <button type="submit" disabled={!name.trim()} className={ACCENT_BUTTON}>
              Create and check out
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
