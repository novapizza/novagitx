import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useBranchExtras } from '@/hooks/useRepo'
import { ACCENT_BUTTON, BUTTON } from '@/components/nova/button-classes'
import { Select } from '@/components/nova/SettingsRows'
import { MessageBox } from '@/components/nova/Feedback'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
  branch: string
  remotes: string[]
  remoteBranches: string[]
}

export function SetUpstreamDialog({ open, onOpenChange, repoPath, branch, remotes, remoteBranches }: Props) {
  const [upstream, setUpstream] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { setUpstream: setUpstreamMutation } = useBranchExtras(repoPath)

  async function handleConfirm() {
    if (!upstream) return
    setError(null)
    try {
      await setUpstreamMutation.mutateAsync({ branch, upstream })
      onOpenChange(false)
    } catch (e: any) { setError(e?.message) }
  }

  const options = remoteBranches.length > 0 ? remoteBranches : remotes.map((r) => `${r}/${branch}`)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>
            Set upstream for <span className="font-mono">{branch}</span>
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-fg-secondary">Tracking branch</span>
          <Select
            value={upstream}
            onChange={setUpstream}
            options={options.map((o) => ({ value: o, label: o }))}
            label="Tracking branch"
            placeholder="Pick a branch"
            className="font-mono"
          />
        </div>
        {error && <MessageBox kind="error" title="Couldn't set upstream" detail={error} />}
        <DialogFooter>
          <button type="button" onClick={() => onOpenChange(false)} className={BUTTON}>
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!upstream || setUpstreamMutation.isPending}
            className={ACCENT_BUTTON}
          >
            {setUpstreamMutation.isPending ? 'Setting…' : 'Set upstream'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
