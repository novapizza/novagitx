import { useEffect, useRef, useState } from 'react'
import { GitBranch, Search, X, SlidersHorizontal, Undo2, History, Ellipsis } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Icon } from '@/components/nova/Icon'
import { BUTTON, ICON_BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import { OnStrip } from '@/components/nova/OnStrip'
import { Segmented } from '@/components/nova/Segmented'
import { MenuOpenStrip } from '@/components/git/TitleBar'
import { useKeyTip } from '@/hooks/useKeyTip'
import type { LogOptions } from '@/types/git'

export type MoreAction =
  | 'merge' | 'rebase' | 'remotes' | 'interactive-rebase' | 'compare' | 'stash'
  | 'format-patch' | 'apply-patch' | 'submodules' | 'clean' | 'bisect' | 'lfs'
  | 'gitignore' | 'gitattributes' | 'mailmap' | 'worktrees' | 'sparse' | 'archive' | 'fsck' | 'settings'

interface BranchBarProps {
  currentBranch: string | null
  isDetached: boolean
  changeCount: number
  stagingShown: boolean
  onShowStaging: () => void
  /** "All branches" in the switch: shows every branch's history and leaves
   *  the staging area for the graph, as the old All branches button did. */
  onAllBranches: () => void
  filter: LogOptions
  onFilterChange: (opts: LogOptions) => void
  undo: { action: string; target: string; unsafe: boolean } | null
  undoPending: boolean
  onUndo: () => void
  reflogOpen: boolean
  onToggleReflog: () => void
  onMore: (action: MoreAction) => void
}

/** The bar under the top bar (design/STYLEGUIDE.md › Branch bar): the
 *  current branch and its changes, the log filter, then Undo, Reflog and
 *  More. 53px like the top bar, bg-toolbar, p-2.5. Advanced opens a second
 *  row with the pickaxe and path fields. */
export function BranchBar({
  currentBranch, isDetached, changeCount, stagingShown, onShowStaging, onAllBranches,
  filter, onFilterChange, undo, undoPending, onUndo, reflogOpen, onToggleReflog, onMore,
}: BranchBarProps) {
  const [author, setAuthor] = useState(filter.author ?? '')
  const [grep, setGrep] = useState(filter.grep ?? '')
  const [pickaxe, setPickaxe] = useState(filter.pickaxe ?? '')
  const [pickaxeRegex, setPickaxeRegex] = useState(filter.pickaxeRegex ?? '')
  const [pathFilter, setPathFilter] = useState(filter.pathFilter ?? '')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reflogTip = useKeyTip('Reflog', 'view.reflog')

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      onFilterChange({
        ...filter,
        author: author.trim() || undefined,
        grep: grep.trim() || undefined,
        pickaxe: pickaxe.trim() || undefined,
        pickaxeRegex: pickaxeRegex.trim() || undefined,
        pathFilter: pathFilter.trim() || undefined,
      })
    }, 300)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [author, grep, pickaxe, pickaxeRegex, pathFilter])

  const advancedSet = !!(pickaxe.trim() || pickaxeRegex.trim() || pathFilter.trim())
  const scope = filter.onlyCurrentBranch ? 'branch' : 'all'

  return (
    <div className="shrink-0 bg-toolbar">
      <div className="h-[53px] pb-px edge-b px-2.5 flex items-center gap-10 min-w-0">
        <div className="flex items-center gap-3 min-w-0 shrink">
          {isDetached ? (
            <span className="text-xs font-semibold text-warning-text whitespace-nowrap">Detached HEAD</span>
          ) : currentBranch && (
            <span className="flex items-center gap-1.5 min-w-0 text-xs font-semibold text-fg" data-tip={currentBranch}>
              <Icon icon={GitBranch} size={16} className="text-fg-secondary" />
              <span className="truncate max-w-[220px]">{currentBranch}</span>
            </span>
          )}
          {changeCount > 0 && (
            <button onClick={onShowStaging} className={`${BUTTON} group/on relative tabular-nums`} aria-pressed={stagingShown}>
              {changeCount} {changeCount === 1 ? 'change' : 'changes'}
              {stagingShown && <OnStrip />}
            </button>
          )}
        </div>

        <div className="flex-1 min-w-0 flex items-center gap-3">
          <SearchField value={grep} onChange={setGrep} placeholder="Filter messages" label="Filter commit messages" className="flex-1 min-w-[100px] max-w-[320px]" />
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Author"
            aria-label="Filter by author"
            className={`${TEXT_FIELD} w-[140px] min-w-[72px] shrink`}
          />
          <button
            onClick={() => setShowAdvanced((v) => !v)}
            className={`${ICON_BUTTON} group/on relative`}
            data-tip="Advanced"
            aria-label="Advanced filters"
            aria-pressed={showAdvanced}
          >
            <Icon icon={SlidersHorizontal} size={16} />
            {(showAdvanced || advancedSet) && <OnStrip />}
          </button>
          <div className="shrink-0">
          <Segmented
            value={scope}
            onChange={(k) => {
              if (k === 'all') onAllBranches()
              else onFilterChange({ ...filter, onlyCurrentBranch: true })
            }}
            options={[
              { key: 'all', label: 'All branches' },
              { key: 'branch', label: 'This branch' },
            ]}
          />
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {undo && (
            <button
              onClick={() => { if (!undo.unsafe) onUndo() }}
              disabled={undoPending}
              aria-disabled={undo.unsafe || undefined}
              className={`${BUTTON} ${undo.unsafe ? '!text-fg-disabled hover:!bg-elevated' : ''}`}
              data-tip={undo.unsafe ? 'Commit or stash first' : `Undo ${undo.action}`}
              aria-label={undo.unsafe ? `Can't undo ${undo.action}: commit or stash your changes first` : `Undo ${undo.action} (back to ${undo.target})`}
            >
              <Icon icon={Undo2} size={16} />
              Undo
            </button>
          )}
          <button onClick={onToggleReflog} className={`${ICON_BUTTON} group/on relative`} data-tip={reflogTip} aria-label="Reflog" aria-pressed={reflogOpen}>
            <Icon icon={History} size={16} />
            {reflogOpen && <OnStrip />}
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className={`${ICON_BUTTON} group/on relative`} data-tip="More" aria-label="More actions">
                <Icon icon={Ellipsis} size={16} />
                <MenuOpenStrip />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuItem onClick={() => onMore('merge')}>Merge…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('rebase')}>Rebase…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('interactive-rebase')}>Interactive rebase…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('remotes')}>Remotes…</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onMore('compare')}>Compare branches…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('stash')}>Stashes…</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onMore('format-patch')}>Format patch…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('apply-patch')}>Apply patch…</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onMore('submodules')}>Submodules…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('clean')}>Clean working tree…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('bisect')}>Bisect…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('lfs')}>Git LFS…</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onMore('gitignore')}>Edit .gitignore…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('gitattributes')}>Edit .gitattributes…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('mailmap')}>Edit .mailmap…</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onMore('worktrees')}>Worktrees…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('sparse')}>Sparse checkout…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('archive')}>Archive…</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onMore('fsck')}>Verify repository…</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {showAdvanced && (
        <div className="h-[53px] pb-px edge-b px-2.5 flex items-center gap-3">
          <SearchField value={pickaxe} onChange={setPickaxe} placeholder="Text added or removed (-S)" label="Pickaxe: text added or removed" className="flex-1 min-w-0 max-w-[360px]" />
          <input
            value={pickaxeRegex}
            onChange={(e) => setPickaxeRegex(e.target.value)}
            placeholder="Regex (-G)"
            aria-label="Pickaxe regex"
            className={`${TEXT_FIELD} w-[180px] font-mono`}
          />
          <input
            value={pathFilter}
            onChange={(e) => setPathFilter(e.target.value)}
            placeholder="Path"
            aria-label="Filter by path"
            className={`${TEXT_FIELD} w-[180px] font-mono`}
          />
        </div>
      )}
    </div>
  )
}

/** Nova's search field: the framed text field, its 16px icon 7px in, a bare
 *  20px × that clears it. */
function SearchField({ value, onChange, placeholder, label, className = '' }: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  label: string
  className?: string
}) {
  return (
    <div className={`relative ${className}`}>
      <Icon icon={Search} size={16} className="absolute left-[7px] top-1/2 -translate-y-1/2 text-fg-tertiary pointer-events-none" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape' && value) { e.preventDefault(); onChange('') } }}
        placeholder={placeholder}
        aria-label={label}
        className={`${TEXT_FIELD} w-full pl-[30px] ${value ? 'pr-7' : ''}`}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 inline-flex items-center justify-center rounded-md text-fg-tertiary hover:text-fg"
          data-tip="Clear"
          aria-label="Clear"
        >
          <Icon icon={X} size={14} />
        </button>
      )}
    </div>
  )
}
