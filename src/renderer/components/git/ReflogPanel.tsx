import { X, RotateCcw, GitCommit } from 'lucide-react'
import { useReflog } from '@/hooks/useRepo'
import type { ReflogEntry } from '@/types/git'
import { Icon } from '@/components/nova/Icon'
import { Wait, EmptyState } from '@/components/nova/Feedback'
import { BARE_ICON_BUTTON } from '@/components/nova/button-classes'
import { fullDate } from '@/lib/dates'

interface ReflogPanelProps {
  repoPath: string | null
  onClose: () => void
  onCheckout?: (hash: string) => void
}

/** A side panel (design/STYLEGUIDE.md › Side panels): a 53px header with
 *  the title and a bare close button, rows on toolbar. */
export function ReflogPanel({ repoPath, onClose, onCheckout }: ReflogPanelProps) {
  const { data: entries = [], isLoading } = useReflog(repoPath)

  return (
    <div className="flex flex-col h-full overflow-hidden bg-toolbar">
      <div className="shrink-0 h-[53px] pb-px edge-b bg-toolbar px-2.5 flex items-center justify-between">
        <span className="text-sm font-semibold text-fg">Reflog</span>
        <button onClick={onClose} className={BARE_ICON_BUTTON} data-tip="Close" aria-label="Close reflog">
          <Icon icon={X} size={16} />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {isLoading && <Wait label="Loading reflog…" />}
        {!isLoading && entries.length === 0 && <EmptyState icon={RotateCcw} label="Reflog is empty" />}
        <div className="divide-y divide-line-subtle">
          {entries.map((entry, i) => (
            <ReflogRow key={i} entry={entry} onCheckout={onCheckout} />
          ))}
        </div>
      </div>
    </div>
  )
}

function ReflogRow({ entry, onCheckout }: { entry: ReflogEntry; onCheckout?: (hash: string) => void }) {
  const time = entry.date ? new Date(entry.date).getTime() : NaN
  const date = Number.isFinite(time) ? fullDate(time / 1000) : ''

  return (
    <div className="group/row hover-overlay min-h-[40px] px-2.5 py-1 flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-fg truncate">{entry.action}</p>
        <p className="mt-0.5 flex items-center gap-2 text-[10px] font-medium text-fg-secondary tabular-nums min-w-0">
          <span className="font-mono shrink-0">{entry.hash.slice(0, 8)}</span>
          <span className="font-mono truncate">{entry.selector}</span>
          {date && <span className="shrink-0 ml-auto">{date}</span>}
        </p>
      </div>
      {onCheckout && (
        <button
          onClick={() => onCheckout(entry.hash)}
          // Shown while the row is under the pointer (Nova › Cards, lists and
          // empty states › Dense lists and tables).
          className="w-6 h-6 shrink-0 inline-flex items-center justify-center rounded-md border border-transparent text-fg-secondary invisible group-hover/row:visible focus-visible:visible hover:bg-toolbar-hover hover:border-line-subtle hover:text-fg"
          data-tip="Check out"
          aria-label={`Check out ${entry.hash.slice(0, 8)}`}
        >
          <Icon icon={GitCommit} size={16} />
        </button>
      )}
    </div>
  )
}
