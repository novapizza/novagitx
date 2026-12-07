import { useState } from 'react'
import { FolderOpen } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { gitApi } from '@/api/git'
import { useRepoStore } from '@/store/repoStore'
import type { RepoInfo } from '@/types/git'
import { Icon } from '@/components/nova/Icon'
import { ACCENT_BUTTON, BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import { MessageBox } from '@/components/nova/Feedback'

interface CloneDialogProps {
  open: boolean
  onClose: () => void
}

export function CloneDialog({ open, onClose }: CloneDialogProps) {
  const { setRepo } = useRepoStore()
  const [url, setUrl] = useState('')
  const [destination, setDestination] = useState('')
  const [depth, setDepth] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function close() {
    setUrl(''); setDestination(''); setDepth(''); setError(null); onClose()
  }

  async function pickDestination() {
    // There's no plain folder picker over IPC yet, so this borrows initRepo's
    // (which also runs git init in the folder) and takes its path.
    const info = await gitApi.initRepo()
    if (info) {
      setDestination(info.path)
    }
  }

  async function handleClone(e: React.FormEvent) {
    e.preventDefault()
    if (!url.trim() || !destination.trim()) return
    setLoading(true)
    setError(null)
    try {
      const depthNum = depth.trim() ? parseInt(depth.trim(), 10) : undefined
      const info: RepoInfo = await gitApi.cloneRepo(url.trim(), destination.trim(), depthNum)
      setRepo(info)
      close()
    } catch (err: any) {
      setError(err?.message ?? 'Clone failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close() }}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Clone repository</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleClone} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Repository URL</span>
            <input
              autoFocus
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/owner/repo.git"
              className={`${TEXT_FIELD} font-mono`}
            />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Destination path</span>
            <div className="flex gap-3">
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={window.appOS.platform === 'win32' ? 'C:\\Users\\you\\Projects\\repo-name' : '/Users/you/Projects/repo-name'}
                aria-label="Destination path"
                className={`${TEXT_FIELD} flex-1 min-w-0 font-mono`}
              />
              <button type="button" onClick={pickDestination} className={BUTTON}>
                <Icon icon={FolderOpen} size={16} />
                Browse
              </button>
            </div>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-secondary">Shallow clone depth (optional)</span>
            <input
              value={depth}
              onChange={(e) => setDepth(e.target.value)}
              placeholder="1"
              type="number"
              min="1"
              className={`${TEXT_FIELD} w-24 font-mono`}
            />
          </label>
          {error && <MessageBox kind="error" title="Couldn't clone" detail={error} />}
          <DialogFooter>
            <button type="button" onClick={close} disabled={loading} className={BUTTON}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={!url.trim() || !destination.trim() || loading}
              className={ACCENT_BUTTON}
            >
              {loading ? 'Cloning…' : 'Clone'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
