import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useFsck } from '@/hooks/useRepo'
import type { FsckResult } from '@/types/git'
import { BUTTON } from '@/components/nova/button-classes'
import { MessageBox, Wait } from '@/components/nova/Feedback'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

export function FsckDialog({ open, onOpenChange, repoPath }: Props) {
  const fsck = useFsck(repoPath)
  const [result, setResult] = useState<FsckResult | null>(null)

  useEffect(() => {
    if (open && repoPath) {
      fsck.mutateAsync().then(setResult).catch(() => setResult({ output: 'fsck failed', hasIssues: true }))
    } else if (!open) {
      setResult(null)
    }
  }, [open, repoPath])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Verify repository (fsck)</DialogTitle>
        </DialogHeader>
        {fsck.isPending && <Wait label="Running git fsck…" />}
        {result && (
          <>
            {result.hasIssues
              ? <MessageBox kind="warning" title="Found issues" />
              : <MessageBox kind="success" title="Repository is healthy" />}
            <pre className="rounded-lg bg-content border border-line p-2.5 text-[11px] leading-4 font-mono text-fg-secondary whitespace-pre-wrap select-text max-h-[320px] overflow-y-auto scrollbar-mac">
              {result.output}
            </pre>
          </>
        )}
        <DialogFooter>
          <button onClick={() => fsck.mutateAsync().then(setResult)} disabled={fsck.isPending} className={BUTTON}>
            Run again
          </button>
          <button onClick={() => onOpenChange(false)} className={BUTTON}>Close</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
