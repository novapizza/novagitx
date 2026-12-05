import { useState } from 'react'
import { Plus, Trash2, FileBox } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useLfsStatus, useLfsMutations } from '@/hooks/useRepo'
import { Icon } from '@/components/nova/Icon'
import { ACCENT_BUTTON, BUTTON, BARE_DANGER_ICON_BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import { EmptyState, MessageBox, Wait } from '@/components/nova/Feedback'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

export function LfsDialog({ open, onOpenChange, repoPath }: Props) {
  const { data: status, isPending } = useLfsStatus(repoPath, open)
  const { install, track, untrack } = useLfsMutations(repoPath)
  const [pattern, setPattern] = useState('')
  const [error, setError] = useState<string | null>(null)

  const busy = install.isPending || track.isPending || untrack.isPending

  async function run<T>(fn: () => Promise<T>) {
    setError(null)
    try { await fn() } catch (e: any) { setError(e?.message ?? String(e)) }
  }

  async function handleTrack() {
    const p = pattern.trim()
    if (!p) return
    await run(async () => { await track.mutateAsync(p); setPattern('') })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Git LFS</DialogTitle>
        </DialogHeader>

        {isPending && <Wait label="Checking LFS status…" />}

        {status && !status.installed && (
          <MessageBox
            kind="warning"
            title="git-lfs isn't installed on this computer"
            detail={<>Install it from git-lfs.com (or with Homebrew: <span className="font-mono">brew install git-lfs</span>), then open this dialog again.</>}
          />
        )}

        {status?.installed && (
          <>
            {/* Tracked patterns */}
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-medium text-fg-secondary">Tracked patterns</p>
              {status.patterns.length === 0 ? (
                <EmptyState icon={FileBox} label="No patterns tracked by LFS" />
              ) : (
                <div className="rounded-lg bg-toolbar border border-line divide-y divide-line-subtle">
                  {status.patterns.map((p) => (
                    <div key={p} className="min-h-[40px] pl-3 pr-1 py-1 flex items-center gap-2">
                      <span className="flex-1 text-[11px] font-medium font-mono text-fg truncate">{p}</span>
                      <button onClick={() => run(() => untrack.mutateAsync(p))} disabled={busy}
                        className={BARE_DANGER_ICON_BUTTON} data-tip="Untrack" aria-label={`Untrack ${p}`}>
                        <Icon icon={Trash2} size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-3 mt-1.5">
                <input value={pattern} onChange={(e) => setPattern(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleTrack() }}
                  placeholder="Pattern to track (e.g. *.psd)"
                  aria-label="Pattern to track"
                  className={`${TEXT_FIELD} flex-1 min-w-0 font-mono`} />
                <button onClick={handleTrack} disabled={!pattern.trim() || busy} className={ACCENT_BUTTON}>
                  <Icon icon={Plus} size={16} />{track.isPending ? 'Tracking…' : 'Track'}
                </button>
              </div>
            </div>

            {/* Managed files */}
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-medium text-fg-secondary tabular-nums">
                Managed objects ({status.files.length})
              </p>
              {status.files.length === 0 ? (
                <EmptyState icon={FileBox} label="No files stored in LFS yet" />
              ) : (
                <div className="rounded-lg bg-toolbar border border-line divide-y divide-line-subtle max-h-[220px] overflow-y-auto scrollbar-mac">
                  {status.files.map((f) => (
                    <div key={f.path} className="min-h-[40px] px-3 py-2 flex items-center gap-2">
                      <Icon icon={FileBox} size={16} className="text-fg-tertiary" />
                      <span className="flex-1 text-[11px] font-medium font-mono text-fg truncate">{f.path}</span>
                      {f.size && <span className="shrink-0 text-[10px] font-medium text-fg-secondary tabular-nums">{f.size}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && <MessageBox kind="error" title="Couldn't update Git LFS" detail={error} />}
          </>
        )}

        <DialogFooter>
          {status?.installed && (
            <button onClick={() => run(() => install.mutateAsync())} disabled={busy} className={BUTTON}>
              {install.isPending ? 'Installing…' : 'Install hooks'}
            </button>
          )}
          <button onClick={() => onOpenChange(false)} className={BUTTON}>Close</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
