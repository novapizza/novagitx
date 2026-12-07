import { useState } from 'react'
import { Check, X, SkipForward, RotateCcw } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { useBisectStatus, useBisectMutations } from '@/hooks/useRepo'
import { Icon } from '@/components/nova/Icon'
import { ACCENT_BUTTON, BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import { MessageBox } from '@/components/nova/Feedback'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

export function BisectDialog({ open, onOpenChange, repoPath }: Props) {
  const { data: status } = useBisectStatus(repoPath, open)
  const { start, mark, skip, reset } = useBisectMutations(repoPath)
  const [bad, setBad] = useState('')
  const [good, setGood] = useState('')
  const [error, setError] = useState<string | null>(null)

  const active = status?.active ?? false
  const found = status?.badCommit ?? null
  const busy = start.isPending || mark.isPending || skip.isPending || reset.isPending

  async function run<T>(fn: () => Promise<T>) {
    setError(null)
    try { await fn() } catch (e: any) { setError(e?.message ?? String(e)) }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Bisect</DialogTitle>
          {!active && (
            <DialogDescription>
              Binary-search the history to find the commit that introduced a bug. Give a known bad and a known good
              revision, or leave them blank and mark revisions after you start.
            </DialogDescription>
          )}
        </DialogHeader>

        {!active && (
          <div className="flex flex-col gap-3">
            <input value={bad} onChange={(e) => setBad(e.target.value)} placeholder="Bad ref (optional, e.g. HEAD)" aria-label="Bad ref"
              className={`${TEXT_FIELD} font-mono`} />
            <input value={good} onChange={(e) => setGood(e.target.value)} placeholder="Good ref (optional, e.g. v1.0)" aria-label="Good ref"
              className={`${TEXT_FIELD} font-mono`} />
          </div>
        )}

        {active && found && (
          <MessageBox
            kind="info"
            title="Found the first bad commit"
            detail={<><span className="font-mono text-fg break-all">{found}</span><br />Reset bisect to leave bisect mode and go back to your branch.</>}
          />
        )}

        {active && !found && (
          <div className="flex flex-col gap-3">
            <div className="rounded-lg bg-toolbar border border-line px-3 py-2">
              {status?.currentRev && (
                <p className="text-[11px] font-medium font-mono text-fg">{status.currentRev.slice(0, 8)}</p>
              )}
              <p className="text-[11px] font-medium text-fg-secondary truncate">{status?.currentSubject ?? 'Testing this revision…'}</p>
              {status?.remainingSteps != null && (
                <p className="mt-0.5 text-[10px] font-medium text-fg-secondary tabular-nums">
                  About {status.remainingSteps} step{status.remainingSteps === 1 ? '' : 's'} left
                </p>
              )}
            </div>
            <p className="text-xs text-fg-secondary">Test the checked-out revision, then mark it.</p>
            <div className="flex gap-3">
              <button onClick={() => run(() => mark.mutateAsync({ term: 'good' }))} disabled={busy} className={BUTTON}>
                <Icon icon={Check} size={16} />Good
              </button>
              <button onClick={() => run(() => mark.mutateAsync({ term: 'bad' }))} disabled={busy} className={BUTTON}>
                <Icon icon={X} size={16} />Bad
              </button>
              <button onClick={() => run(() => skip.mutateAsync(undefined))} disabled={busy} className={BUTTON}>
                <Icon icon={SkipForward} size={16} />Skip
              </button>
            </div>
          </div>
        )}

        {active && status?.log && (
          <pre className="rounded-lg bg-content border border-line p-2.5 text-[11px] leading-4 font-mono text-fg-secondary whitespace-pre-wrap select-text max-h-[200px] overflow-y-auto scrollbar-mac">
            {status.log.trim()}
          </pre>
        )}

        {error && <MessageBox kind="error" title="Couldn't run git bisect" detail={error} />}

        <DialogFooter>
          {active && (
            <button onClick={() => run(() => reset.mutateAsync())} disabled={busy} className={BUTTON}>
              <Icon icon={RotateCcw} size={16} />{reset.isPending ? 'Resetting…' : 'Reset bisect'}
            </button>
          )}
          <button onClick={() => onOpenChange(false)} className={BUTTON}>Close</button>
          {!active && (
            <button
              onClick={() => run(() => start.mutateAsync({ bad: bad.trim() || undefined, good: good.trim() || undefined }))}
              disabled={busy}
              className={ACCENT_BUTTON}
            >{start.isPending ? 'Starting…' : 'Start bisect'}</button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
