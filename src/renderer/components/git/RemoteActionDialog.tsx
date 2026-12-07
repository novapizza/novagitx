import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { ACCENT_BUTTON, BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import { Select, Toggle } from '@/components/nova/SettingsRows'

type Action = 'pull' | 'push'

interface RemoteActionDialogProps {
  action: Action | null
  currentBranch: string | null
  remotes: string[]
  onConfirm: (action: Action, remote: string, branch: string, force: boolean) => void
  onClose: () => void
}

export function RemoteActionDialog({
  action,
  currentBranch,
  remotes,
  onConfirm,
  onClose,
}: RemoteActionDialogProps) {
  const defaultRemote = remotes.includes('origin') ? 'origin' : remotes[0] ?? 'origin'
  const [remote, setRemote] = useState(defaultRemote)
  const [branch, setBranch] = useState(currentBranch ?? '')
  const [force, setForce] = useState(false)

  useEffect(() => {
    setRemote(remotes.includes('origin') ? 'origin' : remotes[0] ?? 'origin')
    setBranch(currentBranch ?? '')
    setForce(false)
  }, [action, currentBranch, remotes])

  if (!action) return null

  const isPull = action === 'pull'
  const title = isPull ? 'Pull' : 'Push'

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!branch.trim()) return
    onConfirm(action!, remote, branch.trim(), force)
    onClose()
  }

  return (
    <Dialog open={!!action} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Remote</span>
            {remotes.length > 1 ? (
              <Select
                value={remote}
                onChange={setRemote}
                options={remotes.map((r) => ({ value: r, label: r }))}
                label="Remote"
                className="font-mono"
              />
            ) : (
              <div className="h-8 px-2.5 flex items-center rounded-lg bg-elevated border border-line text-xs font-medium font-mono text-fg-secondary">
                {remote || 'origin'}
              </div>
            )}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Branch</span>
            <input
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className={`${TEXT_FIELD} font-mono`}
            />
          </label>
          {!isPull && (
            <label className="flex items-center justify-between gap-3 text-xs font-medium text-fg-secondary">
              Force push (--force-with-lease)
              <Toggle checked={force} onChange={setForce} label="Force push" />
            </label>
          )}
          <DialogFooter>
            <button type="button" onClick={onClose} className={BUTTON}>
              Cancel
            </button>
            <button type="submit" disabled={!branch.trim()} className={ACCENT_BUTTON}>
              {title}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
