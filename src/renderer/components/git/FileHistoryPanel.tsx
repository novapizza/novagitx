import { useState } from 'react'
import { X, History } from 'lucide-react'
import { useFileHistory } from '@/hooks/useRepo'
import type { GitRevision } from '@/types/git'
import { Icon } from '@/components/nova/Icon'
import { Avatar } from '@/components/nova/Avatar'
import { Wait, EmptyState } from '@/components/nova/Feedback'
import { ICON_BUTTON } from '@/components/nova/button-classes'
import { fullDate } from '@/lib/dates'

interface FileHistoryPanelProps {
  repoPath: string | null
  filePath: string
  onClose: () => void
  onSelectCommit?: (commit: GitRevision) => void
}

/** A file's commits, in the details panel's right pane. */
export function FileHistoryPanel({ repoPath, filePath, onClose, onSelectCommit }: FileHistoryPanelProps) {
  const { data: commits = [], isLoading } = useFileHistory(repoPath, filePath)
  const [selected, setSelected] = useState<string | null>(null)

  function handleSelect(commit: GitRevision) {
    setSelected(commit.objectId)
    onSelectCommit?.(commit)
  }

  return (
    <div className="flex flex-col h-full min-w-0 overflow-hidden bg-content">
      <div className="shrink-0 h-10 px-2.5 border-b border-line bg-toolbar flex items-center gap-3">
        <span className="shrink-0 text-xs font-semibold text-fg">History</span>
        <span className="flex-1 min-w-0 truncate font-mono text-[11px] text-fg-secondary">{filePath}</span>
        <button onClick={onClose} className={ICON_BUTTON} data-tip="Close" aria-label="Close history">
          <Icon icon={X} size={16} />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {isLoading && <Wait label="Loading history…" />}
        {!isLoading && commits.length === 0 && <EmptyState icon={History} label="No history found" />}
        <div className="divide-y divide-line-subtle">
          {commits.map((commit) => {
            const isActive = commit.objectId === selected
            return (
              <button
                key={commit.objectId}
                onClick={() => handleSelect(commit)}
                className={`hover-overlay w-full min-h-[40px] px-3 py-2 flex items-center gap-2.5 text-left ${isActive ? 'selection-ring' : ''}`}
                aria-current={isActive || undefined}
              >
                <Avatar name={commit.author} size={24} />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-fg truncate">{commit.subject}</p>
                  <p className="mt-0.5 flex items-center gap-2 text-[10px] font-medium text-fg-secondary tabular-nums min-w-0">
                    <span className="font-mono shrink-0">{commit.objectId.slice(0, 8)}</span>
                    <span className="truncate">{commit.author}, {fullDate(commit.authorUnixTime)}</span>
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
