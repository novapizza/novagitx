import { useState } from 'react'
import { Trash2, Eye, File, Folder, FolderCheck } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { useCleanDryRun, useCleanMutation } from '@/hooks/useRepo'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait, EmptyState } from '@/components/nova/Feedback'
import { BUTTON, ACCENT_BUTTON, DANGER_BUTTON } from '@/components/nova/button-classes'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

export function CleanDialog({ open, onOpenChange, repoPath }: Props) {
  const [previewed, setPreviewed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const { data: entries = [], isFetching, refetch } = useCleanDryRun(repoPath, previewed)
  const cleanMutation = useCleanMutation(repoPath)

  function handleOpen(o: boolean) {
    if (!o) { setPreviewed(false); setDone(false); setError(null) }
    onOpenChange(o)
  }

  async function handlePreview() {
    setPreviewed(true)
    await refetch()
  }

  async function handleClean() {
    setError(null)
    try {
      await cleanMutation.mutateAsync()
      setDone(true)
      setPreviewed(false)
    } catch (e: any) { setError(e?.message) }
  }

  const count = `${entries.length} ${entries.length !== 1 ? 'items' : 'item'}`

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-[min(480px,calc(100vw-32px))]">
        <DialogHeader>
          <DialogTitle>Clean working tree</DialogTitle>
          {!previewed && !done && (
            <DialogDescription>
              Preview the untracked files and folders that would be removed, then confirm.
            </DialogDescription>
          )}
        </DialogHeader>

        {done && <MessageBox kind="success" title="Working tree cleaned" />}

        {previewed && !done && (
          <>
            {isFetching && <Wait label="Scanning…" />}
            {!isFetching && entries.length === 0 && <EmptyState icon={FolderCheck} label="Nothing to clean" />}
            {entries.length > 0 && (
              <div className="max-h-[240px] overflow-y-auto rounded-lg bg-toolbar border border-line divide-y divide-line-subtle">
                <div className="h-7 px-3 flex items-center text-[10px] font-medium text-fg-secondary tabular-nums">
                  {count} would be removed
                </div>
                {entries.map((e, i) => (
                  <div key={i} className="h-7 px-3 flex items-center gap-2">
                    <Icon icon={e.isDir ? Folder : File} size={14} className="text-fg-tertiary" label={e.isDir ? 'Folder' : 'File'} />
                    <span className="min-w-0 truncate font-mono text-[11px] font-medium text-fg">{e.path}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {error && <MessageBox kind="error" title="Couldn't clean working tree" detail={error} />}

        <DialogFooter>
          <button type="button" onClick={() => handleOpen(false)} className={BUTTON}>
            {done ? 'Close' : 'Cancel'}
          </button>
          {!done && !previewed && (
            <button onClick={handlePreview} disabled={isFetching} className={ACCENT_BUTTON}>
              <Icon icon={Eye} size={16} />
              Preview
            </button>
          )}
          {previewed && !done && entries.length > 0 && (
            <button onClick={handleClean} disabled={cleanMutation.isPending} className={DANGER_BUTTON}>
              <Icon icon={Trash2} size={16} />
              {cleanMutation.isPending ? 'Removing…' : `Remove ${count}`}
            </button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
