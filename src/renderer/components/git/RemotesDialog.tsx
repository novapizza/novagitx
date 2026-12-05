import { useState } from 'react'
import { Cloud, Plus, Trash2, Pencil, RefreshCw } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useRemotes, useRemoteMutationsCRUD } from '@/hooks/useRepo'
import type { Remote } from '@/types/git'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait, EmptyState } from '@/components/nova/Feedback'
import { BUTTON, ACCENT_BUTTON, BARE_ICON_BUTTON, BARE_DANGER_ICON_BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'

interface RemotesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  repoPath: string | null
}

export function RemotesDialog({ open, onOpenChange, repoPath }: RemotesDialogProps) {
  const { data: remotes = [], isLoading } = useRemotes(repoPath)
  const { add, remove, rename, prune } = useRemoteMutationsCRUD(repoPath)
  const [addingNew, setAddingNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [editingRemote, setEditingRemote] = useState<Remote | null>(null)
  const [editName, setEditName] = useState('')

  function handleAdd() {
    if (!newName.trim() || !newUrl.trim()) return
    add.mutate({ name: newName.trim(), url: newUrl.trim() }, {
      onSuccess: () => { setNewName(''); setNewUrl(''); setAddingNew(false) },
    })
  }

  function handleRename() {
    if (!editingRemote || !editName.trim()) return
    rename.mutate({ oldName: editingRemote.name, newName: editName.trim() }, {
      onSuccess: () => setEditingRemote(null),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manage remotes</DialogTitle>
        </DialogHeader>

        {isLoading && <Wait label="Loading remotes…" />}

        {remotes.length === 0 && !isLoading && <EmptyState icon={Cloud} label="No remotes" />}

        {remotes.length > 0 && (
          <div className="rounded-lg bg-toolbar border border-line divide-y divide-line-subtle overflow-y-auto min-h-0">
            {remotes.map((remote) => (
              <div key={remote.name} className="min-h-[40px] px-3 py-1 flex items-center gap-3">
                {editingRemote?.name === remote.name ? (
                  <>
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') setEditingRemote(null) }}
                      className={`${TEXT_FIELD} flex-1 min-w-0 font-mono`}
                      placeholder="New remote name"
                    />
                    <button onClick={() => setEditingRemote(null)} className={BUTTON}>
                      Cancel
                    </button>
                    <button onClick={handleRename} disabled={rename.isPending} className={ACCENT_BUTTON}>
                      {rename.isPending ? 'Renaming…' : 'Rename'}
                    </button>
                  </>
                ) : (
                  <>
                    <Icon icon={Cloud} size={16} className="text-fg-secondary" />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[11px] font-medium text-fg truncate">{remote.name}</p>
                      <p className="font-mono text-[10px] font-medium text-fg-secondary truncate">{remote.fetchUrl}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={() => { setEditingRemote(remote); setEditName(remote.name) }}
                        className={BARE_ICON_BUTTON}
                        data-tip="Rename"
                        aria-label={`Rename ${remote.name}`}
                      >
                        <Icon icon={Pencil} size={16} />
                      </button>
                      <button
                        onClick={() => prune.mutate(remote.name)}
                        disabled={prune.isPending}
                        className={BARE_ICON_BUTTON}
                        data-tip="Prune"
                        aria-label={`Prune stale remote-tracking branches of ${remote.name}`}
                      >
                        <Icon icon={RefreshCw} size={16} />
                      </button>
                      <button
                        onClick={() => remove.mutate(remote.name)}
                        disabled={remove.isPending}
                        className={BARE_DANGER_ICON_BUTTON}
                        data-tip="Remove"
                        aria-label={`Remove ${remote.name}`}
                      >
                        <Icon icon={Trash2} size={16} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {addingNew ? (
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-fg-secondary">Add remote</label>
            <div className="flex gap-3">
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Name (e.g. origin)"
                aria-label="Remote name"
                className={`${TEXT_FIELD} w-36 font-mono`}
              />
              <input
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAddingNew(false) }}
                placeholder="URL"
                aria-label="Remote URL"
                className={`${TEXT_FIELD} flex-1 min-w-0 font-mono`}
              />
            </div>
            {add.isError && (
              <MessageBox kind="error" title="Couldn't add remote" detail={String((add.error as any)?.message ?? '')} />
            )}
            <div className="flex justify-end gap-3">
              <button onClick={() => setAddingNew(false)} className={BUTTON}>
                Cancel
              </button>
              <button
                onClick={handleAdd}
                disabled={!newName.trim() || !newUrl.trim() || add.isPending}
                className={ACCENT_BUTTON}
              >
                {add.isPending ? 'Adding…' : 'Add remote'}
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setAddingNew(true)} className={`${BUTTON} self-start`}>
            <Icon icon={Plus} size={16} />
            Add remote
          </button>
        )}

        <DialogFooter>
          <button onClick={() => onOpenChange(false)} className={BUTTON}>
            Done
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
