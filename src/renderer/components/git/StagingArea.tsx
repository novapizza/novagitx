import { useState, useMemo } from 'react'
import { Plus, Minus, GitCommit, Archive, Trash2, Copy, FileText, FileDiff, LoaderCircle, CircleAlert } from 'lucide-react'
import type { GitItemStatus, DiffLine } from '@/types/git'
import { useStatus, useCommitMutations, useCommitMutationsExtra, useStashMutations, useWorkingDiff, useStagedDiff, useHunkMutations, useSignedCommit } from '@/hooks/useRepo'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { SplitDiffBody, DiffModeToggle } from './SplitDiff'
import { computeIntraLineSegments, SegmentedText } from '@/lib/wordDiff'
import { useUiStore } from '@/store/uiStore'
import { Icon } from '@/components/nova/Icon'
import { Toggle } from '@/components/nova/SettingsRows'
import { ACCENT_BUTTON, BUTTON, ICON_BUTTON, TEXT_AREA, TEXT_FIELD, BARE_ICON_BUTTON } from '@/components/nova/button-classes'
import { OnStrip } from '@/components/nova/OnStrip'
import { FileStatusTag } from './FileStatusTag'
import { PanelEmpty } from './DetailsPanel'
import { DIFF_BODY, DIFF_GUTTER, lineBg, lineFg } from './diffLook'
import { formatCombo } from '@/lib/keys'
import { cleanError } from '@/lib/toast'

interface StagingAreaProps {
  repoPath: string | null
  onAddToGitignore?: (pattern: string) => void
}

type SelectedFile = { path: string; kind: 'unstaged' | 'staged' } | null

/** The working tree (design/STYLEGUIDE.md › Details panel and staging
 *  area): one bar, then the unstaged and staged files, the selected file's
 *  diff with hunk staging, and the commit box. */
export function StagingArea({ repoPath, onAddToGitignore }: StagingAreaProps) {
  const { data: status = [] } = useStatus(repoPath)
  const { stage, unstage, commit } = useCommitMutations(repoPath)
  const { discard, amend } = useCommitMutationsExtra(repoPath)
  const stash = useStashMutations(repoPath)
  const signedCommit = useSignedCommit(repoPath)
  const [message, setMessage] = useState('')
  const [amendMode, setAmendMode] = useState(false)
  const [signCommit, setSignCommit] = useState(false)
  const [stashMsg, setStashMsg] = useState('')
  const [showStashInput, setShowStashInput] = useState(false)
  const [selected, setSelected] = useState<SelectedFile>(null)

  const staged = status.filter((f) => f.isStaged)
  const unstaged = status.filter((f) => !f.isStaged)

  const { data: workingDiffFiles = [] } = useWorkingDiff(
    repoPath,
    selected?.kind === 'unstaged' ? selected.path : null,
  )
  const { data: stagedDiffFiles = [] } = useStagedDiff(
    repoPath,
    selected?.kind === 'staged' ? selected.path : null,
  )
  const diffLines: DiffLine[] = selected?.kind === 'staged'
    ? (stagedDiffFiles[0]?.lines ?? [])
    : (workingDiffFiles[0]?.lines ?? [])

  function handleCommit() {
    if (!message.trim()) return
    const trimmed = message.trim()
    if (amendMode) {
      amend.mutate(trimmed, { onSuccess: () => { setMessage(''); setAmendMode(false) } })
    } else if (signCommit) {
      signedCommit.mutate(trimmed, { onSuccess: () => setMessage('') })
    } else {
      commit.mutate(trimmed, { onSuccess: () => setMessage('') })
    }
  }

  function handleStash() {
    stash.save.mutate(stashMsg.trim() || undefined, {
      onSuccess: () => { setStashMsg(''); setShowStashInput(false) },
    })
  }

  const busy = commit.isPending || amend.isPending || signedCommit.isPending
  const commitError = commit.error || amend.error || signedCommit.error

  return (
    <div className="flex flex-col h-full overflow-hidden bg-content">
      <div className="shrink-0 h-[53px] pb-px edge-b bg-toolbar px-2.5 flex items-center gap-10 min-w-0">
        <div className="flex items-baseline gap-2 shrink-0">
          <span className="text-xs font-semibold text-fg">Working tree</span>
          <span className="text-[10px] font-medium text-fg-secondary tabular-nums">{staged.length} staged, {unstaged.length} unstaged</span>
        </div>
        <div className="flex-1 min-w-0 flex items-center justify-end gap-3">
          {selected && (
            <>
              <span className="min-w-0 truncate font-mono text-[11px] text-fg-secondary" data-tip={selected.path}>{selected.path}</span>
              <DiffModeToggle />
              <button
                onClick={() => navigator.clipboard.writeText(diffLines.map((l) => l.text).join('\n'))}
                className={ICON_BUTTON}
                data-tip="Copy"
                aria-label="Copy diff"
              >
                <Icon icon={Copy} size={16} />
              </button>
            </>
          )}
        </div>
        <button onClick={() => setShowStashInput((v) => !v)} className={`${BUTTON} group/on relative`} aria-pressed={showStashInput}>
          <Icon icon={Archive} size={16} />
          Stash
          {showStashInput && <OnStrip />}
        </button>
      </div>

      {showStashInput && (
        <div className="shrink-0 h-[53px] pb-px edge-b bg-toolbar px-2.5 flex items-center gap-3">
          <input
            autoFocus
            value={stashMsg}
            onChange={(e) => setStashMsg(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleStash(); if (e.key === 'Escape') setShowStashInput(false) }}
            placeholder="Stash message (optional)"
            aria-label="Stash message"
            className={`${TEXT_FIELD} flex-1 min-w-0 max-w-[480px]`}
          />
          <button onClick={() => setShowStashInput(false)} className={BUTTON}>Cancel</button>
          <button
            onClick={handleStash}
            disabled={stash.save.isPending || status.length === 0}
            className={ACCENT_BUTTON}
          >
            {stash.save.isPending ? 'Saving…' : 'Save stash'}
          </button>
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-[240px_minmax(0,1fr)_260px]">
        <div className="border-r border-line flex flex-col min-h-0 overflow-y-auto bg-toolbar">
          <ListCaption
            label={`Unstaged (${unstaged.length})`}
            action={unstaged.length > 0 && (
              <button onClick={() => unstaged.forEach((f) => stage.mutate(f.name))} className={BARE_ICON_BUTTON} data-tip="Stage all" aria-label="Stage all">
                <Icon icon={Plus} size={16} />
              </button>
            )}
          />
          {unstaged.map((f) => (
            <FileRow
              key={f.name}
              file={f}
              active={selected?.kind === 'unstaged' && selected.path === f.name}
              onClick={() => setSelected({ path: f.name, kind: 'unstaged' })}
              action={<RowAction icon={Plus} tip="Stage" onClick={() => stage.mutate(f.name)} />}
              onDiscard={() => discard.mutate(f.name)}
              onAddToGitignore={f.isNew && onAddToGitignore ? () => onAddToGitignore(f.name) : undefined}
            />
          ))}
          {unstaged.length === 0 && <p className="h-7 px-2.5 flex items-center text-xs font-medium text-fg-tertiary">No changes</p>}

          <ListCaption
            label={`Staged (${staged.length})`}
            divider
            action={staged.length > 0 && (
              <button onClick={() => staged.forEach((f) => unstage.mutate(f.name))} className={BARE_ICON_BUTTON} data-tip="Unstage all" aria-label="Unstage all">
                <Icon icon={Minus} size={16} />
              </button>
            )}
          />
          {staged.map((f) => (
            <FileRow
              key={f.name}
              file={f}
              active={selected?.kind === 'staged' && selected.path === f.name}
              onClick={() => setSelected({ path: f.name, kind: 'staged' })}
              action={<RowAction icon={Minus} tip="Unstage" onClick={() => unstage.mutate(f.name)} />}
            />
          ))}
          {staged.length === 0 && <p className="h-7 px-2.5 flex items-center text-xs font-medium text-fg-tertiary">Nothing staged</p>}
        </div>

        <DiffPane
          repoPath={repoPath}
          filePath={selected?.path ?? null}
          lines={diffLines}
          kind={selected?.kind ?? null}
        />

        <div className="flex flex-col p-2.5 gap-3 border-l border-line bg-toolbar min-h-0">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={amendMode ? 'New message for the last commit' : 'Commit message'}
            aria-label="Commit message"
            onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleCommit() }}
            className={`${TEXT_AREA} flex-1 min-h-0 font-mono`}
          />
          <label className="flex items-center justify-between gap-3 text-xs font-medium text-fg-secondary">
            Amend last commit
            <Toggle checked={amendMode} onChange={setAmendMode} label="Amend last commit" />
          </label>
          <label className={`flex items-center justify-between gap-3 text-xs font-medium ${amendMode ? 'text-fg-disabled' : 'text-fg-secondary'}`}>
            Sign with GPG
            <Toggle checked={signCommit} onChange={setSignCommit} label="Sign with GPG" disabled={amendMode} />
          </label>
          <button
            onClick={handleCommit}
            disabled={!message.trim() || (staged.length === 0 && !amendMode) || busy}
            className={`${ACCENT_BUTTON} justify-center w-full`}
            data-tip={`Commit (${formatCombo('Mod+Enter')})`}
          >
            <Icon icon={busy ? LoaderCircle : GitCommit} size={16} className={busy ? 'animate-spin' : ''} />
            {busy ? (amendMode ? 'Amending…' : 'Committing…') : amendMode ? 'Amend' : signCommit ? 'Commit signed' : 'Commit'}
          </button>
          {commitError && (
            <div className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 bg-danger-subtle">
              <Icon icon={CircleAlert} size={14} className="text-danger-text" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-fg leading-4">{amendMode ? "Couldn't amend" : "Couldn't commit"}</p>
                <p className="mt-0.5 text-[11px] font-medium text-fg-secondary leading-4 break-words">{cleanError(commitError) ?? 'Git gave no reason'}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** A file list's caption: Caption rank, its bulk action at the right. */
function ListCaption({ label, action, divider }: { label: string; action?: React.ReactNode; divider?: boolean }) {
  return (
    <div className={`sticky top-0 z-10 h-10 pl-2.5 pr-1 flex items-center justify-between bg-toolbar text-xs font-medium text-fg-secondary tabular-nums ${divider ? 'border-t border-line-subtle' : ''}`}>
      {label}
      {action}
    </div>
  )
}

/** A file row's own action: 24px, bare, shown while the row is under the
 *  pointer (Nova › Buttons and controls › Hide or disable). */
function RowAction({ icon, tip, onClick }: { icon: typeof Plus; tip: string; onClick: () => void }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick() }}
      data-tip={tip}
      aria-label={tip}
      className="w-6 h-6 shrink-0 inline-flex items-center justify-center rounded-md border border-transparent text-fg-secondary invisible group-hover/row:visible focus-visible:visible hover:bg-toolbar-hover hover:border-line-subtle hover:text-fg"
    >
      <Icon icon={icon} size={16} />
    </button>
  )
}

// Build a minimal unified diff patch for a single hunk
function buildHunkPatch(filePath: string, lines: DiffLine[], hunkIndex: number): string {
  const hunks: { headerIdx: number }[] = []
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].type === 'hunk') hunks.push({ headerIdx: i })
  }
  const hunk = hunks[hunkIndex]
  if (!hunk) return ''
  const start = hunk.headerIdx
  const end = hunks[hunkIndex + 1]?.headerIdx ?? lines.length

  const hunkLines = lines.slice(start, end)
  const body = hunkLines
    .map((l) => {
      if (l.type === 'hunk') return l.text
      if (l.type === 'add') return `+${l.text}`
      if (l.type === 'del') return `-${l.text}`
      return ` ${l.text}`
    })
    .join('\n')

  return `diff --git a/${filePath} b/${filePath}\n--- a/${filePath}\n+++ b/${filePath}\n${body}\n`
}

function DiffPane({
  repoPath,
  filePath,
  lines,
  kind,
}: {
  repoPath: string | null
  filePath: string | null
  lines: DiffLine[]
  kind: 'unstaged' | 'staged' | null
}) {
  const { stageHunk, unstageHunk } = useHunkMutations(repoPath)
  const viewMode = useUiStore((s) => s.diffViewMode)
  const segMap = useMemo(() => computeIntraLineSegments(lines), [lines])

  if (!filePath) return <PanelEmpty icon={FileDiff} label="No file picked" />
  if (lines.length === 0) return <PanelEmpty icon={FileDiff} label="No changes in this file" />

  // Find hunk boundary indices
  const hunkIndices: number[] = []
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].type === 'hunk') hunkIndices.push(i)
  }

  return (
    <div className={`overflow-auto ${DIFF_BODY}`}>
      {viewMode === 'split' ? (
        <SplitDiffBody lines={lines} />
      ) : (
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((l, i) => {
              const fg = lineFg(l.type)
              const sign = l.type === 'add' ? '+' : l.type === 'del' ? '−' : ' '
              const hunkIdx = l.type === 'hunk' ? hunkIndices.indexOf(i) : -1
              return (
                <tr key={i} className={lineBg(l.type)}>
                  <td className={DIFF_GUTTER}>{l.oldLineNum ?? ''}</td>
                  <td className={DIFF_GUTTER}>{l.newLineNum ?? ''}</td>
                  <td className={`select-none w-5 text-center ${fg}`}>{sign}</td>
                  <td className={`pl-2 whitespace-pre ${fg} w-full`}>
                    {segMap.has(l) ? (
                      <SegmentedText segments={segMap.get(l)!} kind={l.type === 'add' ? 'add' : 'del'} />
                    ) : (
                      l.text
                    )}
                  </td>
                  {l.type === 'hunk' && hunkIdx !== -1 ? (
                    <td className="px-2 py-1 text-right select-none">
                      <button
                        onClick={() => {
                          const patch = buildHunkPatch(filePath, lines, hunkIdx)
                          if (kind === 'staged') unstageHunk.mutate(patch)
                          else stageHunk.mutate(patch)
                        }}
                        className="h-6 px-2.5 rounded-md bg-elevated border border-line font-sans text-xs font-medium text-fg-secondary whitespace-nowrap hover:bg-elevated-hover hover:text-fg"
                      >
                        {kind === 'staged' ? 'Unstage hunk' : 'Stage hunk'}
                      </button>
                    </td>
                  ) : <td />}
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}

function FileRow({
  file, active, onClick, action, onDiscard, onAddToGitignore,
}: {
  file: GitItemStatus
  active?: boolean
  onClick: () => void
  action: React.ReactNode
  onDiscard?: () => void
  onAddToGitignore?: () => void
}) {
  const label = file.isRenamed && file.oldName ? `${file.oldName} → ${file.name}` : file.name
  const status = file.isNew ? 'A' : file.isDeleted ? 'D' : file.isRenamed ? 'R' : file.isUnmerged ? 'U' : 'M'
  const hasMenu = onDiscard || onAddToGitignore

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          onClick={onClick}
          className={`group/row hover-overlay h-7 pl-2.5 pr-1 flex items-center gap-2 ${active ? 'selection-ring' : ''}`}
          aria-current={active || undefined}
        >
          <FileStatusTag status={status} />
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-fg">{label}</span>
          {action}
        </div>
      </ContextMenuTrigger>
      {hasMenu && (
        <ContextMenuContent className="w-48">
          {onAddToGitignore && <ContextMenuItem icon={FileText} onClick={onAddToGitignore}>Add to .gitignore</ContextMenuItem>}
          {onDiscard && onAddToGitignore && <ContextMenuSeparator />}
          {onDiscard && <ContextMenuItem icon={Trash2} danger onClick={onDiscard}>Discard changes</ContextMenuItem>}
        </ContextMenuContent>
      )}
    </ContextMenu>
  )
}
