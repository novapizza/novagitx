import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { useRebaseMutations } from '@/hooks/useRepo'
import type { RefGroups } from '@/types/git'
import { ACCENT_BUTTON, BUTTON, DANGER_BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import { MessageBox } from '@/components/nova/Feedback'

interface RebaseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  repoPath: string | null
  refs: RefGroups
  currentBranch: string | null
}

export function RebaseDialog({ open, onOpenChange, repoPath, refs, currentBranch }: RebaseDialogProps) {
  const [onto, setOnto] = useState('')
  const { rebase, abort } = useRebaseMutations(repoPath)

  const allBranches = [
    ...refs.branches.filter((b) => b.name !== currentBranch).map((b) => b.name),
    ...refs.remotes.map((r) => `${r.remote}/${r.name}`),
  ]

  function handleRebase() {
    if (!onto.trim()) return
    rebase.mutate(onto.trim(), {
      onSuccess: () => { onOpenChange(false); setOnto('') },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rebase</DialogTitle>
          <DialogDescription>
            Replays the commits on <span className="font-mono font-medium text-fg">{currentBranch ?? 'HEAD'}</span> on
            top of the branch you pick. If conflicts come up, you resolve them by hand.
          </DialogDescription>
        </DialogHeader>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-fg-secondary">Onto</span>
          <input
            list="rebase-branches"
            value={onto}
            onChange={(e) => setOnto(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleRebase() }}
            placeholder="Branch or commit"
            autoFocus
            className={`${TEXT_FIELD} w-full font-mono`}
          />
          <datalist id="rebase-branches">
            {allBranches.map((b) => <option key={b} value={b} />)}
          </datalist>
        </label>

        {rebase.isError && (
          <MessageBox
            kind="error"
            title="Couldn't rebase"
            detail={<span className="whitespace-pre-wrap">{String((rebase.error as any)?.message ?? '')}</span>}
          />
        )}

        <DialogFooter>
          <button
            onClick={() => abort.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
            disabled={abort.isPending}
            className={DANGER_BUTTON}
          >
            {abort.isPending ? 'Aborting…' : 'Abort rebase'}
          </button>
          <div className="flex-1" />
          <button onClick={() => onOpenChange(false)} className={BUTTON}>
            Cancel
          </button>
          <button
            onClick={handleRebase}
            disabled={!onto.trim() || rebase.isPending}
            className={ACCENT_BUTTON}
          >
            {rebase.isPending ? 'Rebasing…' : 'Rebase'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
