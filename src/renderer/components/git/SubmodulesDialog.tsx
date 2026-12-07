import { useState } from 'react'
import { Folder, Plus, RefreshCw, Trash2, LoaderCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useSubmodules, useSubmoduleMutations } from '@/hooks/useRepo'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait, EmptyState } from '@/components/nova/Feedback'
import { BUTTON, ACCENT_BUTTON, BARE_DANGER_ICON_BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

/** A failure: "Couldn't …" with git's message as the detail. */
type Failure = { title: string; detail?: string }

export function SubmodulesDialog({ open, onOpenChange, repoPath }: Props) {
  const [adding, setAdding] = useState(false)
  const [url, setUrl] = useState('')
  const [path, setPath] = useState('')
  const [error, setError] = useState<Failure | null>(null)

  const { data: submodules = [], isLoading } = useSubmodules(repoPath)
  const { add, update, remove } = useSubmoduleMutations(repoPath)

  async function handleAdd() {
    if (!url || !path) return
    setError(null)
    try {
      await add.mutateAsync({ url, path })
      setUrl('')
      setPath('')
      setAdding(false)
    } catch (e: any) { setError({ title: 'Couldn\'t add submodule', detail: e?.message }) }
  }

  async function handleUpdate() {
    setError(null)
    try { await update.mutateAsync() } catch (e: any) { setError({ title: 'Couldn\'t update submodules', detail: e?.message }) }
  }

  async function handleRemove(p: string) {
    setError(null)
    try { await remove.mutateAsync(p) } catch (e: any) { setError({ title: `Couldn't remove ${p}`, detail: e?.message }) }
  }

  // Status as meta text in its status colour: clean green, modified orange.
  const STATUS: Record<string, { label: string; cls: string }> = {
    clean: { label: 'Clean', cls: 'text-success-text' },
    modified: { label: 'Modified', cls: 'text-warning-text' },
    uninitialized: { label: 'Uninitialized', cls: 'text-fg-secondary' },
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(560px,calc(100vw-32px))]">
        <DialogHeader>
          <DialogTitle>Submodules</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-3">
          <button onClick={() => setAdding((a) => !a)} className={BUTTON}>
            <Icon icon={Plus} size={16} />
            Add
          </button>
          <button onClick={handleUpdate} disabled={update.isPending} className={BUTTON}>
            <Icon icon={update.isPending ? LoaderCircle : RefreshCw} size={16} className={update.isPending ? 'animate-spin' : ''} />
            {update.isPending ? 'Updating…' : 'Update all'}
          </button>
        </div>

        {adding && (
          <div className="flex flex-col gap-2">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Repository URL"
              aria-label="Repository URL"
              className={`${TEXT_FIELD} font-mono`}
            />
            <input
              value={path}
              onChange={(e) => setPath(e.target.value)}
              placeholder="Local path (e.g. vendor/lib)"
              aria-label="Local path"
              className={`${TEXT_FIELD} font-mono`}
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setAdding(false)} className={BUTTON}>
                Cancel
              </button>
              <button onClick={handleAdd} disabled={!url || !path || add.isPending} className={ACCENT_BUTTON}>
                {add.isPending ? 'Adding…' : 'Add submodule'}
              </button>
            </div>
          </div>
        )}

        {isLoading && <Wait label="Loading submodules…" />}

        {!isLoading && submodules.length === 0 && <EmptyState icon={Folder} label="No submodules" />}

        {submodules.length > 0 && (
          <div className="max-h-[280px] overflow-y-auto rounded-lg bg-toolbar border border-line divide-y divide-line-subtle">
            {submodules.map((s) => {
              const status = STATUS[s.status] ?? { label: s.status, cls: 'text-fg-secondary' }
              return (
                <div key={s.path} className="min-h-[40px] px-3 py-2 flex items-center gap-3">
                  <Icon icon={Folder} size={16} className="text-fg-tertiary" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-medium text-fg truncate">{s.path}</span>
                      <span className={`shrink-0 text-[10px] font-medium ${status.cls}`}>{status.label}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] font-medium text-fg-secondary truncate">{s.url}</p>
                    {s.hash && <p className="mt-0.5 font-mono text-[10px] font-medium text-fg-tertiary">{s.hash.slice(0, 8)}</p>}
                  </div>
                  <button
                    onClick={() => handleRemove(s.path)}
                    disabled={remove.isPending}
                    className={BARE_DANGER_ICON_BUTTON}
                    data-tip="Remove"
                    aria-label={`Remove ${s.path}`}
                  >
                    <Icon icon={Trash2} size={16} />
                  </button>
                </div>
              )
            })}
          </div>
        )}

        {error && <MessageBox kind="error" title={error.title} detail={error.detail} />}

        <DialogFooter>
          <button onClick={() => onOpenChange(false)} className={BUTTON}>
            Done
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
