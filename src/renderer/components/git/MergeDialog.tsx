import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ACCENT_BUTTON, BUTTON } from '@/components/nova/button-classes'
import { Select } from '@/components/nova/SettingsRows'

type Strategy = 'merge' | 'no-ff' | 'squash'

interface MergeDialogProps {
  open: boolean
  branches: string[]
  currentBranch: string | null
  onConfirm: (branch: string, strategy: Strategy) => void
  onClose: () => void
  initialBranch?: string
}

export function MergeDialog({ open, branches, currentBranch, onConfirm, onClose, initialBranch }: MergeDialogProps) {
  const [branch, setBranch] = useState(initialBranch ?? '')
  const [strategy, setStrategy] = useState<Strategy>('merge')

  const available = branches.filter((b) => b !== currentBranch)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!branch) return
    onConfirm(branch, strategy)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>
            Merge into <span className="font-mono">{currentBranch}</span>
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Branch to merge</span>
            <Select
              value={branch}
              onChange={setBranch}
              options={available.map((b) => ({ value: b, label: b }))}
              label="Branch to merge"
              placeholder="Pick a branch"
              className="font-mono"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Strategy</span>
            {/* Option cards (Nova › Buttons and controls): each has a hint,
                so a segmented control would lose them. */}
            <div role="radiogroup" aria-label="Strategy" className="grid gap-2">
              {([
                ['merge', 'Fast-forward if possible'],
                ['no-ff', 'Always create a merge commit (--no-ff)'],
                ['squash', 'Squash all commits (--squash)'],
              ] as [Strategy, string][]).map(([val, desc]) => {
                const picked = strategy === val
                return (
                  <button
                    key={val}
                    type="button"
                    role="radio"
                    aria-checked={picked}
                    onClick={() => setStrategy(val)}
                    className={`text-left rounded-lg bg-elevated border p-2.5 ${
                      picked ? 'ring-1 ring-inset ring-accent border-accent' : 'border-line hover:border-line-strong'
                    }`}
                  >
                    <p className="font-mono text-[11px] font-semibold text-fg">{val}</p>
                    <p className="mt-0.5 text-[10px] font-medium text-fg-secondary">{desc}</p>
                  </button>
                )
              })}
            </div>
          </div>

          <DialogFooter>
            <button type="button" onClick={onClose} className={BUTTON}>
              Cancel
            </button>
            <button type="submit" disabled={!branch} className={ACCENT_BUTTON}>
              Merge
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
