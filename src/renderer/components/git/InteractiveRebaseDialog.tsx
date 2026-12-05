import { useState, useEffect } from 'react'
import { GripVertical, ChevronDown, ChevronUp } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useRebaseCommits, useInteractiveRebaseMutation } from '@/hooks/useRepo'
import type { RebaseCommit } from '@/types/git'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait } from '@/components/nova/Feedback'
import { Select } from '@/components/nova/SettingsRows'
import { BUTTON, ACCENT_BUTTON, BARE_ICON_BUTTON } from '@/components/nova/button-classes'

type Action = RebaseCommit['action']

const ACTIONS: { value: Action; label: string }[] = (['pick', 'reword', 'edit', 'squash', 'fixup', 'drop'] as Action[])
  .map((a) => ({ value: a, label: a }))

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
  branches: string[]
  currentBranch: string | null
}

export function InteractiveRebaseDialog({ open, onOpenChange, repoPath, branches, currentBranch }: Props) {
  const [base, setBase] = useState('')
  const [commits, setCommits] = useState<RebaseCommit[]>([])
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const available = branches.filter((b) => b !== currentBranch)
  const { data: rebaseCommits, isFetching } = useRebaseCommits(repoPath, base || null)
  const rebaseMutation = useInteractiveRebaseMutation(repoPath)

  useEffect(() => {
    if (rebaseCommits) setCommits([...rebaseCommits])
  }, [rebaseCommits])

  function moveUp(i: number) {
    if (i === 0) return
    setCommits((cs) => { const a = [...cs]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; return a })
  }

  function moveDown(i: number) {
    if (i >= commits.length - 1) return
    setCommits((cs) => { const a = [...cs]; [a[i], a[i + 1]] = [a[i + 1], a[i]]; return a })
  }

  function setAction(i: number, action: Action) {
    setCommits((cs) => cs.map((c, idx) => idx === i ? { ...c, action } : c))
  }

  function handleDragStart(i: number) { setDragIdx(i) }
  function handleDragOver(e: React.DragEvent, i: number) { e.preventDefault(); setDragOver(i) }
  function handleDrop(i: number) {
    if (dragIdx === null || dragIdx === i) { setDragIdx(null); setDragOver(null); return }
    setCommits((cs) => {
      const a = [...cs]
      const [item] = a.splice(dragIdx, 1)
      a.splice(i, 0, item)
      return a
    })
    setDragIdx(null)
    setDragOver(null)
  }

  async function handleSubmit() {
    if (!base || commits.length === 0) return
    setError(null)
    try {
      await rebaseMutation.mutateAsync({ base, commits })
      onOpenChange(false)
    } catch (e: any) {
      setError(e?.message ?? 'Rebase failed')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(600px,calc(100vw-32px))]">
        <DialogHeader>
          <DialogTitle>Interactive rebase</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-fg-secondary">Rebase onto</span>
          <Select
            value={base}
            onChange={setBase}
            options={available.map((b) => ({ value: b, label: b }))}
            label="Rebase onto"
            placeholder="Pick a branch"
            className="font-mono"
          />
        </div>

        {isFetching && <Wait label="Loading commits…" />}

        {commits.length > 0 && (
          <div className="flex flex-col gap-2 min-h-0">
            <p className="text-[10px] font-medium text-fg-secondary">Drag to reorder. The top commit is applied first.</p>
            <div className="max-h-[340px] overflow-y-auto rounded-lg bg-toolbar border border-line divide-y divide-line-subtle">
              {commits.map((c, i) => {
                const dropped = c.action === 'drop'
                return (
                  <div
                    key={c.hash + i}
                    draggable
                    onDragStart={() => handleDragStart(i)}
                    onDragOver={(e) => handleDragOver(e, i)}
                    onDrop={() => handleDrop(i)}
                    className={`hover-overlay h-10 pl-1.5 pr-1 flex items-center gap-2 ${dragOver === i ? 'selection-ring' : ''}`}
                  >
                    <span className="cursor-grab text-fg-tertiary">
                      <Icon icon={GripVertical} size={16} />
                    </span>
                    <Select
                      value={c.action}
                      onChange={(a) => setAction(i, a)}
                      options={ACTIONS}
                      label={`Action for ${c.hash.slice(0, 8)}`}
                      className="w-[92px] font-mono"
                    />
                    <span className={`shrink-0 font-mono text-[11px] font-medium ${dropped ? 'text-fg-disabled' : 'text-fg-tertiary'}`}>{c.hash.slice(0, 8)}</span>
                    <span className={`flex-1 min-w-0 truncate text-[11px] font-medium ${dropped ? 'text-fg-disabled' : 'text-fg'}`}>{c.subject}</span>
                    <div className="flex items-center shrink-0">
                      <button
                        onClick={() => moveUp(i)}
                        disabled={i === 0}
                        className={BARE_ICON_BUTTON}
                        data-tip="Up"
                        aria-label="Move up"
                      >
                        <Icon icon={ChevronUp} size={16} />
                      </button>
                      <button
                        onClick={() => moveDown(i)}
                        disabled={i >= commits.length - 1}
                        className={BARE_ICON_BUTTON}
                        data-tip="Down"
                        aria-label="Move down"
                      >
                        <Icon icon={ChevronDown} size={16} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {error && <MessageBox kind="error" title="Couldn't rebase" detail={error} />}

        <DialogFooter>
          <button type="button" onClick={() => onOpenChange(false)} className={BUTTON}>
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!base || commits.length === 0 || rebaseMutation.isPending}
            className={ACCENT_BUTTON}
          >
            {rebaseMutation.isPending ? 'Rebasing…' : 'Start rebase'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
