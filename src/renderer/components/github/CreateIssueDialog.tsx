import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useIssueMutations } from '@/hooks/useGitHub'
import { toast } from '@/lib/toast'
import { ACCENT_BUTTON, BUTTON, TEXT_AREA, TEXT_FIELD } from '@/components/nova/button-classes'

interface Props {
  open: boolean
  onClose: () => void
  owner: string | null
  repo: string | null
}

export function CreateIssueDialog({ open, onClose, owner, repo }: Props) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const { create } = useIssueMutations(owner, repo)

  useEffect(() => {
    if (open) { setTitle(''); setBody('') }
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!owner || !repo || !title.trim()) return
    const issue = await create.mutateAsync({ title: title.trim(), body: body.trim() || undefined })
    toast(`Issue #${issue.number} created`)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !create.isPending) onClose() }}>
      <DialogContent className="max-w-[min(480px,calc(100vw-32px))]">
        <DialogHeader>
          <DialogTitle>New issue</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Title</span>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={TEXT_FIELD}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Description (optional)</span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={6}
              className={TEXT_AREA}
            />
          </label>
          <DialogFooter>
            <button type="button" onClick={onClose} disabled={create.isPending} className={BUTTON}>
              Cancel
            </button>
            <button type="submit" disabled={create.isPending || !title.trim()} className={ACCENT_BUTTON}>
              {create.isPending ? 'Creating…' : 'Create issue'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
