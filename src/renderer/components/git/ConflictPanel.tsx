import { CircleAlert, GitMerge } from 'lucide-react'
import { useConflicts, useConflictMutations } from '@/hooks/useRepo'
import type { ConflictFile } from '@/types/git'
import { Icon } from '@/components/nova/Icon'
import { BUTTON } from '@/components/nova/button-classes'

interface ConflictPanelProps {
  repoPath: string | null
  onOpenEditor?: (filePath: string) => void
}

/** Merge conflicts over the staging area: a red message box (Nova ›
 *  Dialogs › Messages inside) with a row per file: Resolve opens the merge
 *  editor; Ours and Theirs take one side. */
export function ConflictPanel({ repoPath, onOpenEditor }: ConflictPanelProps) {
  const { data: conflicts = [] } = useConflicts(repoPath)
  const resolve = useConflictMutations(repoPath)

  if (conflicts.length === 0) return null

  return (
    <div className="shrink-0 m-2.5 rounded-lg border border-line bg-danger-subtle overflow-hidden">
      <div className="h-8 px-3 flex items-center gap-2">
        <Icon icon={CircleAlert} size={14} className="text-danger-text" />
        <span className="text-xs font-medium text-fg tabular-nums">
          {conflicts.length} merge {conflicts.length === 1 ? 'conflict' : 'conflicts'}
        </span>
      </div>
      <div className="divide-y divide-line-subtle border-t border-line-subtle">
        {conflicts.map((f) => (
          <ConflictRow
            key={f.path}
            conflict={f}
            isPending={resolve.isPending}
            onResolve={(strategy) => resolve.mutate({ filePath: f.path, strategy })}
            onOpenEditor={onOpenEditor ? () => onOpenEditor(f.path) : undefined}
          />
        ))}
      </div>
    </div>
  )
}

function ConflictRow({
  conflict,
  isPending,
  onResolve,
  onOpenEditor,
}: {
  conflict: ConflictFile
  isPending: boolean
  onResolve: (strategy: 'ours' | 'theirs') => void
  onOpenEditor?: () => void
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-1.5">
      <span className="font-mono text-[11px] text-fg truncate flex-1">{conflict.path}</span>
      <div className="flex items-center gap-3 shrink-0">
        <button onClick={() => onResolve('ours')} disabled={isPending} className={BUTTON} data-tip="Keep HEAD">
          Ours
        </button>
        <button onClick={() => onResolve('theirs')} disabled={isPending} className={BUTTON} data-tip="Use MERGE_HEAD">
          Theirs
        </button>
        {onOpenEditor && (
          <button onClick={onOpenEditor} disabled={isPending} className={BUTTON}>
            <Icon icon={GitMerge} size={16} />
            Resolve…
          </button>
        )}
      </div>
    </div>
  )
}

/** A compact conflict count. */
export function ConflictIndicator({ repoPath }: { repoPath: string | null }) {
  const { data: conflicts = [] } = useConflicts(repoPath)
  if (conflicts.length === 0) return null
  return (
    <span className="flex items-center gap-1 text-[10px] font-medium text-danger-text tabular-nums">
      <Icon icon={CircleAlert} size={14} />
      {conflicts.length} {conflicts.length === 1 ? 'conflict' : 'conflicts'}
    </span>
  )
}
