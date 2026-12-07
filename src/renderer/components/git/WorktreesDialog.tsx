import { useState } from 'react'
import { FolderOpen, Plus, Trash2, Lock } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useWorktrees, useWorktreeMutations } from '@/hooks/useRepo'
import { gitApi } from '@/api/git'
import { Icon } from '@/components/nova/Icon'
import { ACCENT_BUTTON, BUTTON, BARE_DANGER_ICON_BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import { EmptyState, MessageBox, Wait } from '@/components/nova/Feedback'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

export function WorktreesDialog({ open, onOpenChange, repoPath }: Props) {
  const { data: trees = [], isLoading } = useWorktrees(repoPath)
  const { add, remove, prune } = useWorktreeMutations(repoPath)
  const [adding, setAdding] = useState(false)
  const [path, setPath] = useState('')
  const [ref, setRef] = useState('HEAD')
  const [newBranch, setNewBranch] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function pickDir() {
    const p = await gitApi.openDirDialog()
    if (p) setPath(p)
  }

  async function handleAdd() {
    setError(null)
    try {
      await add.mutateAsync({ path, ref, newBranch: newBranch || undefined })
      setPath(''); setRef('HEAD'); setNewBranch(''); setAdding(false)
    } catch (e: any) { setError(e?.message) }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Worktrees</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <Wait label="Loading worktrees…" />
        ) : trees.length === 0 ? (
          <EmptyState icon={FolderOpen} label="No worktrees" />
        ) : (
          <div className="rounded-lg bg-toolbar border border-line divide-y divide-line-subtle">
            {trees.map((t) => (
              <div key={t.path} className="min-h-[40px] px-3 py-2 flex items-center gap-2">
                <Icon icon={FolderOpen} size={16} className="text-fg-tertiary" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-medium font-mono text-fg truncate">{t.path}</span>
                    {t.isMain && <span className="shrink-0 text-[10px] font-medium text-fg-secondary">(main)</span>}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[10px] font-medium text-fg-secondary">
                    <span className="font-mono truncate">{t.branch ? t.branch : `Detached at ${t.hash.slice(0, 8)}`}</span>
                    {t.isLocked && (
                      <span className="inline-flex items-center gap-1 text-warning-text">
                        <Icon icon={Lock} size={14} />Locked
                      </span>
                    )}
                    {t.isPrunable && <span className="text-danger-text">Prunable</span>}
                  </div>
                </div>
                {!t.isMain && (
                  <button
                    onClick={() => remove.mutate({ path: t.path, force: t.isLocked })}
                    className={BARE_DANGER_ICON_BUTTON}
                    data-tip="Remove"
                    aria-label="Remove worktree"
                  >
                    <Icon icon={Trash2} size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {!adding && (
          <div className="flex gap-3">
            <button onClick={() => setAdding(true)} className={BUTTON}>
              <Icon icon={Plus} size={16} />
              Add worktree
            </button>
            <button onClick={() => prune.mutate()} disabled={prune.isPending} className={BUTTON}>
              {prune.isPending ? 'Pruning…' : 'Prune'}
            </button>
          </div>
        )}

        {adding && (
          <div className="rounded-lg bg-toolbar border border-line p-3 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <input value={path} onChange={(e) => setPath(e.target.value)} placeholder="Path" aria-label="Path"
                className={`${TEXT_FIELD} flex-1 min-w-0 font-mono`} />
              <button onClick={pickDir} className={BUTTON}>
                <Icon icon={FolderOpen} size={16} />
                Browse
              </button>
            </div>
            <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Ref (branch or commit)" aria-label="Ref"
              className={`${TEXT_FIELD} font-mono`} />
            <input value={newBranch} onChange={(e) => setNewBranch(e.target.value)} placeholder="New branch (optional)" aria-label="New branch"
              className={`${TEXT_FIELD} font-mono`} />
            {error && <MessageBox kind="error" title="Couldn't add worktree" detail={error} />}
            <div className="flex gap-3 justify-end">
              <button onClick={() => { setAdding(false); setError(null) }} className={BUTTON}>Cancel</button>
              <button onClick={handleAdd} disabled={!path || !ref || add.isPending} className={ACCENT_BUTTON}>
                {add.isPending ? 'Adding…' : 'Add worktree'}
              </button>
            </div>
          </div>
        )}

        <DialogFooter>
          <button onClick={() => onOpenChange(false)} className={BUTTON}>Close</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
