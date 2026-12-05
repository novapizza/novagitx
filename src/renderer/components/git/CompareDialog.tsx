import { useState } from 'react'
import { ArrowLeftRight, GitCompare, FileDiff, Check } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useCompareDiff } from '@/hooks/useRepo'
import type { DiffFile, RefGroups } from '@/types/git'
import { Icon } from '@/components/nova/Icon'
import { Wait, EmptyState } from '@/components/nova/Feedback'
import { Select } from '@/components/nova/SettingsRows'
import { BUTTON } from '@/components/nova/button-classes'
import { FileStatusTag } from './FileStatusTag'
import { UnifiedDiff } from './DetailsPanel'
import { DIFF_BODY } from './diffLook'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
  refs: RefGroups
}

export function CompareDialog({ open, onOpenChange, repoPath, refs }: Props) {
  const [ref1, setRef1] = useState('')
  const [ref2, setRef2] = useState('')
  const [selectedFile, setSelectedFile] = useState<string | null>(null)

  const allRefs = [
    ...refs.branches.map((b) => b.name),
    ...refs.remotes.map((r) => r.completeName.replace('refs/remotes/', '')),
    ...refs.tags.map((t) => t.name),
  ]
  const refOptions = allRefs.map((r) => ({ value: r, label: r }))

  const { data: diff = [], isFetching } = useCompareDiff(
    repoPath,
    ref1 || null,
    ref2 || null,
    null
  )

  const { data: fileDiff = [] } = useCompareDiff(
    repoPath,
    ref1 || null,
    ref2 || null,
    selectedFile
  )

  const displayed: DiffFile[] = selectedFile ? fileDiff : diff

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(1100px,calc(100vw-32px))] h-[80vh]">
        <DialogHeader>
          <DialogTitle>Compare branches</DialogTitle>
        </DialogHeader>
        <div className="flex items-center gap-3">
          <Select
            value={ref1}
            onChange={(v) => { setRef1(v); setSelectedFile(null) }}
            options={refOptions}
            label="Base"
            placeholder="Base"
            className="flex-1 min-w-0 font-mono"
          />
          <Icon icon={ArrowLeftRight} size={16} className="text-fg-tertiary" />
          <Select
            value={ref2}
            onChange={(v) => { setRef2(v); setSelectedFile(null) }}
            options={refOptions}
            label="Compare with"
            placeholder="Compare with"
            className="flex-1 min-w-0 font-mono"
          />
        </div>

        <div className="flex-1 min-h-0 flex gap-3">
          {/* File list */}
          <div className="w-[220px] shrink-0 rounded-lg bg-toolbar border border-line overflow-y-auto">
            {isFetching && <Wait label="Loading changes…" />}
            {!isFetching && !ref1 && !ref2 && <EmptyState icon={GitCompare} label="Select two refs to compare" />}
            {!isFetching && ref1 && ref2 && diff.length === 0 && <EmptyState icon={Check} label="No differences" />}
            <div className="divide-y divide-line-subtle">
              {diff.map((f: DiffFile, i: number) => (
                <button
                  key={i}
                  onClick={() => setSelectedFile(selectedFile === f.path ? null : f.path)}
                  className={`hover-overlay w-full h-7 px-2.5 flex items-center gap-2 text-left ${selectedFile === f.path ? 'selection-ring' : ''}`}
                  aria-current={selectedFile === f.path || undefined}
                >
                  <FileStatusTag status={f.status} />
                  <span className="min-w-0 truncate font-mono text-[11px] font-medium text-fg" data-tip={f.path}>{f.path}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Diff view */}
          <div className="flex-1 min-w-0 overflow-y-auto rounded-lg border border-line bg-content p-2.5 flex flex-col gap-2.5">
            {displayed.length === 0 && ref1 && ref2 && !selectedFile && (
              <EmptyState icon={FileDiff} label="Select a file to see its diff" className="flex-1" />
            )}
            {displayed.map((f: DiffFile, fi: number) => (
              <div key={fi} className="shrink-0 rounded-lg border border-line overflow-hidden">
                <div className="h-7 px-2.5 flex items-center gap-2 bg-toolbar border-b border-line-subtle">
                  <FileStatusTag status={f.status} />
                  <span className="min-w-0 truncate font-mono text-[11px] font-medium text-fg">{f.path}</span>
                </div>
                <div className={`overflow-x-auto ${DIFF_BODY}`}>
                  <UnifiedDiff lines={f.lines} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <button onClick={() => onOpenChange(false)} className={BUTTON}>
            Done
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
