import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { ACCENT_BUTTON, BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'

interface CreateTagDialogProps {
  open: boolean
  commitHash: string | null
  onConfirm: (name: string, hash: string, message?: string) => void
  onClose: () => void
}

export function CreateTagDialog({ open, commitHash, onConfirm, onClose }: CreateTagDialogProps) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  function close() { setName(''); setMessage(''); onClose() }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !commitHash) return
    onConfirm(name.trim(), commitHash, message.trim() || undefined)
    close()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close() }}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle>Create tag</DialogTitle>
          {commitHash && (
            <DialogDescription>
              At <span className="font-mono font-medium text-fg">{commitHash.slice(0, 8)}</span>
            </DialogDescription>
          )}
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Tag name</span>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="v1.0.0"
              className={`${TEXT_FIELD} font-mono`}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Message (annotated tag, optional)</span>
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Release notes"
              className={TEXT_FIELD}
            />
          </label>
          <DialogFooter>
            <button type="button" onClick={close} className={BUTTON}>
              Cancel
            </button>
            <button type="submit" disabled={!name.trim()} className={ACCENT_BUTTON}>
              Create tag
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
