import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { gitApi } from '@/api/git'
import { usePullRequestMutations } from '@/hooks/useGitHub'
import { toast } from '@/lib/toast'
import { describeGitError } from '@/lib/gitError'
import { Toggle } from '@/components/nova/SettingsRows'
import { ACCENT_BUTTON, BUTTON, TEXT_AREA, TEXT_FIELD } from '@/components/nova/button-classes'

interface Props {
  open: boolean
  onClose: () => void
  repoPath: string | null
  owner: string | null
  repo: string | null
  currentBranch: string | null
  defaultBase: string
  /** Prefill the title from the latest commit subject. */
  defaultTitle?: string
}

export function CreatePRDialog({
  open, onClose, repoPath, owner, repo, currentBranch, defaultBase, defaultTitle,
}: Props) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [base, setBase] = useState(defaultBase)
  const [draft, setDraft] = useState(false)
  const [pushing, setPushing] = useState(false)
  const { create } = usePullRequestMutations(owner, repo)

  useEffect(() => {
    if (open) {
      setTitle(defaultTitle ?? '')
      setBody('')
      setBase(defaultBase)
      setDraft(false)
    }
  }, [open, defaultTitle, defaultBase])

  const busy = pushing || create.isPending

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!owner || !repo || !currentBranch || !title.trim()) return
    try {
      // Ensure the head branch exists on the remote before opening the PR.
      setPushing(true)
      await gitApi.push(repoPath!, 'origin', currentBranch, false)
      setPushing(false)

      const pr = await create.mutateAsync({
        title: title.trim(), body: body.trim() || undefined, head: currentBranch, base, draft,
      })
      toast(`Pull request #${pr.number} created`)
      onClose()
    } catch (err) {
      setPushing(false)
      const { description } = describeGitError(err)
      toast("Couldn't create pull request", { kind: 'error', detail: description })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !busy) onClose() }}>
      <DialogContent className="max-w-[min(480px,calc(100vw-32px))]">
        <DialogHeader>
          <DialogTitle>New pull request</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="min-w-0 truncate text-xs font-medium text-fg-secondary">
              Merge <span className="text-fg">{currentBranch ?? 'no branch'}</span> into
            </span>
            <input
              value={base}
              onChange={(e) => setBase(e.target.value)}
              aria-label="Base branch"
              className={TEXT_FIELD}
            />
          </label>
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
              rows={5}
              className={TEXT_AREA}
            />
          </label>
          <div className="flex items-center gap-2">
            <Toggle checked={draft} onChange={setDraft} label="Create as draft" />
            <span className="text-xs font-medium text-fg-secondary">Create as draft</span>
          </div>
          <DialogFooter>
            <button type="button" onClick={onClose} disabled={busy} className={BUTTON}>
              Cancel
            </button>
            <button type="submit" disabled={busy || !title.trim() || !currentBranch} className={ACCENT_BUTTON}>
              {pushing ? 'Pushing…' : create.isPending ? 'Creating…' : 'Create pull request'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
