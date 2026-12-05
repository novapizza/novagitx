import { useState, useMemo } from 'react'
import { Copy, History, GitBranch, ShieldCheck, ShieldAlert, ShieldOff, FileDiff } from 'lucide-react'
import type { GitRevision, DiffLine } from '@/types/git'
import { useDiff, useFileDiff, useCommitSignature } from '@/hooks/useRepo'
import { FileHistoryPanel } from './FileHistoryPanel'
import { BlameView } from './BlameView'
import { SplitDiffBody, DiffModeToggle } from './SplitDiff'
import { computeIntraLineSegments, SegmentedText } from '@/lib/wordDiff'
import { useUiStore } from '@/store/uiStore'
import { fullDate } from '@/lib/dates'
import { Icon } from '@/components/nova/Icon'
import { Avatar } from '@/components/nova/Avatar'
import { Segmented } from '@/components/nova/Segmented'
import { ICON_BUTTON } from '@/components/nova/button-classes'
import { FileStatusTag } from './FileStatusTag'
import { Wait, EmptyState } from '@/components/nova/Feedback'
import { DIFF_BODY, DIFF_GUTTER, lineBg, lineFg } from './diffLook'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'

interface DetailsPanelProps {
  commit: GitRevision | null
  repoPath: string | null
}

type PanelView = 'diff' | 'history' | 'blame'

const FILE_LIST_MIN = 160
const FILE_LIST_MAX = 900
const FILE_LIST_DEFAULT = 280


/** The selected commit: one bar (Commit | Diff, and for a diff its file,
 *  view and Copy), then the changed files at the left and the commit or the
 *  file's diff at the right (design/STYLEGUIDE.md › Details panel). */
export function DetailsPanel({ commit, repoPath }: DetailsPanelProps) {
  const [tab, setTab] = useState<'commit' | 'diff'>('diff')
  const [activeFile, setActiveFile] = useState<string | null>(null)
  const [panelView, setPanelView] = useState<PanelView>('diff')
  const [historyFile, setHistoryFile] = useState<string | null>(null)
  const [blameFile, setBlameFile] = useState<string | null>(null)

  const { data: files = [] } = useDiff(repoPath, commit?.objectId ?? null)

  const fileListWidth = useUiStore((s) => s.detailsFileListWidth)
  const setFileListWidth = useUiStore((s) => s.setDetailsFileListWidth)

  function startFileListResize(e: React.MouseEvent) {
    e.preventDefault()
    const startX = e.clientX
    const startW = fileListWidth
    // Leave at least FILE_LIST_MIN for the diff/commit pane on the right.
    const container = (e.currentTarget as HTMLElement).parentElement
    const max = Math.max(FILE_LIST_MIN, Math.min(FILE_LIST_MAX, (container?.clientWidth ?? Infinity) - FILE_LIST_MIN))
    function onMove(ev: MouseEvent) {
      setFileListWidth(Math.round(Math.min(max, Math.max(FILE_LIST_MIN, startW + ev.clientX - startX))))
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  const resolvedFile = activeFile ?? files[0]?.path ?? null
  const showingDiff = panelView === 'diff' && tab === 'diff'
  const { data: diffFiles, isLoading: diffLoading } = useFileDiff(repoPath, commit?.objectId ?? null, showingDiff ? resolvedFile : null)
  const lines: DiffLine[] = diffFiles?.[0]?.lines ?? []

  function openHistory(path: string) {
    setHistoryFile(path)
    setPanelView('history')
  }

  function openBlame(path: string) {
    setBlameFile(path)
    setPanelView('blame')
  }

  const rightPane = (() => {
    if (panelView === 'history' && historyFile) {
      return (
        <FileHistoryPanel
          repoPath={repoPath}
          filePath={historyFile}
          onClose={() => setPanelView('diff')}
        />
      )
    }
    if (panelView === 'blame' && blameFile) {
      return (
        <BlameView
          repoPath={repoPath}
          filePath={blameFile}
          commitHash={commit?.objectId}
          onClose={() => setPanelView('diff')}
        />
      )
    }
    if (tab === 'commit' && commit) {
      return <CommitInfo commit={commit} repoPath={repoPath} />
    }
    return <DiffView filePath={resolvedFile} lines={lines} isLoading={diffLoading} />
  })()

  const view = panelView === 'diff' ? tab : panelView
  const viewOptions: { key: 'commit' | 'diff' | 'history' | 'blame'; label: string }[] = [
    { key: 'commit', label: 'Commit' },
    { key: 'diff', label: 'Diff' },
  ]
  if (panelView === 'history' && historyFile) viewOptions.push({ key: 'history', label: `History: ${historyFile.split('/').pop()}` })
  if (panelView === 'blame' && blameFile) viewOptions.push({ key: 'blame', label: `Blame: ${blameFile.split('/').pop()}` })

  return (
    <div className="flex flex-col h-full overflow-hidden bg-content">
      <div className="shrink-0 h-[53px] pb-px edge-b bg-toolbar px-2.5 flex items-center gap-10 min-w-0">
        <Segmented
          value={view}
          onChange={(k) => {
            if (k === 'commit' || k === 'diff') { setTab(k); setPanelView('diff') }
          }}
          options={viewOptions}
        />
        {showingDiff && resolvedFile && (
          <div className="flex-1 min-w-0 flex items-center justify-end gap-3">
            <span className="min-w-0 truncate font-mono text-[11px] text-fg-secondary" data-tip={resolvedFile}>{resolvedFile}</span>
            <DiffModeToggle />
            <button
              onClick={() => navigator.clipboard.writeText(lines.map((l) => l.text).join('\n'))}
              className={ICON_BUTTON}
              data-tip="Copy"
              aria-label="Copy diff"
            >
              <Icon icon={Copy} size={16} />
            </button>
          </div>
        )}
      </div>

      <div
        className="relative flex-1 min-h-0 grid overflow-hidden"
        style={{ gridTemplateColumns: `${fileListWidth}px minmax(0, 1fr)` }}
      >
        {/* The file list's right edge: drag to resize, double-click to reset. */}
        <div
          onMouseDown={startFileListResize}
          onDoubleClick={() => setFileListWidth(FILE_LIST_DEFAULT)}
          aria-hidden
          className="absolute top-0 bottom-0 z-10 w-1.5 cursor-col-resize"
          style={{ left: fileListWidth - 3 }}
        />
        <div className="min-w-0 border-r border-line overflow-y-auto bg-toolbar">
          <div className="h-7 px-2.5 flex items-center text-[10px] font-medium text-fg-secondary tabular-nums">
            {files.length} changed {files.length === 1 ? 'file' : 'files'}
          </div>
          {files.map((f) => {
            const isActive = f.path === resolvedFile && showingDiff
            return (
              <ContextMenu key={f.path}>
                <ContextMenuTrigger asChild>
                  <button
                    onClick={() => { setActiveFile(f.path); setPanelView('diff'); setTab('diff') }}
                    className={`hover-overlay w-full h-7 px-2.5 flex items-center gap-2 text-left ${isActive ? 'selection-ring' : ''}`}
                    aria-current={isActive || undefined}
                  >
                    <FileStatusTag status={f.status} />
                    <span className="min-w-0 truncate font-mono text-[11px] text-fg">{f.path}</span>
                    <span className="ml-auto shrink-0 flex items-center gap-1 text-[10px] font-medium tabular-nums">
                      <span className="text-success-text">+{f.addedLines}</span>
                      <span className="text-danger-text">−{f.removedLines}</span>
                    </span>
                  </button>
                </ContextMenuTrigger>
                <ContextMenuContent className="w-48">
                  <ContextMenuItem icon={History} onClick={() => openHistory(f.path)}>File history</ContextMenuItem>
                  <ContextMenuItem icon={GitBranch} onClick={() => openBlame(f.path)}>Blame</ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            )
          })}
        </div>

        {rightPane}
      </div>
    </div>
  )
}

/** A wait, filling its panel. */
export function PanelWait({ label }: { label: string }) {
  return <Wait label={label} className="h-full" />
}

/** An empty state, filling its panel. */
export function PanelEmpty({ icon, label }: { icon: typeof FileDiff; label: string }) {
  return <EmptyState icon={icon} label={label} className="h-full" />
}

/** A unified diff table (the details panel, the staging area). */
export function UnifiedDiff({ lines }: { lines: DiffLine[] }) {
  const segMap = useMemo(() => computeIntraLineSegments(lines), [lines])
  return (
    <table className="w-full border-collapse">
      <tbody>
        {lines.map((l, i) => {
          const fg = lineFg(l.type)
          const sign = l.type === 'add' ? '+' : l.type === 'del' ? '−' : ' '
          return (
            <tr key={i} className={lineBg(l.type)}>
              <td className={DIFF_GUTTER}>{l.oldLineNum ?? ''}</td>
              <td className={DIFF_GUTTER}>{l.newLineNum ?? ''}</td>
              <td className={`select-none w-5 text-center ${fg}`}>{sign}</td>
              <td className={`pl-2 pr-4 whitespace-pre ${fg}`}>
                {segMap.has(l) ? (
                  <SegmentedText segments={segMap.get(l)!} kind={l.type === 'add' ? 'add' : 'del'} />
                ) : (
                  l.text
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function DiffView({ filePath, lines, isLoading }: { filePath: string | null; lines: DiffLine[]; isLoading: boolean }) {
  const viewMode = useUiStore((s) => s.diffViewMode)
  if (!filePath) return <PanelEmpty icon={FileDiff} label="No file picked" />
  if (isLoading) return <PanelWait label="Loading diff…" />
  return (
    <div className={`overflow-auto ${DIFF_BODY}`}>
      {viewMode === 'split' ? <SplitDiffBody lines={lines} /> : <UnifiedDiff lines={lines} />}
    </div>
  )
}

function CommitInfo({ commit, repoPath }: { commit: GitRevision; repoPath: string | null }) {
  const { data: sig } = useCommitSignature(repoPath, commit.objectId)
  return (
    <div className="overflow-y-auto p-3 bg-content">
      <div className="flex items-start gap-3">
        <Avatar name={commit.author} size={32} />
        <div className="min-w-0 flex-1">
          {/* The message takes a selection, so it can be copied
              (design/STYLEGUIDE.md › Differs). */}
          <p className="text-sm font-semibold text-fg select-text">{commit.subject}</p>
          {commit.body && <p className="mt-2 text-xs text-fg-secondary whitespace-pre-wrap select-text">{commit.body}</p>}
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 max-w-xl">
            <Field label="Author" value={`${commit.author} <${commit.authorEmail}>`} />
            <Field label="Date" value={fullDate(commit.authorUnixTime)} />
            <Field label="Hash" value={commit.objectId} mono />
            {commit.parentIds.length > 0 && (
              <Field label={commit.parentIds.length === 1 ? 'Parent' : 'Parents'} value={commit.parentIds.map((p) => p.slice(0, 8)).join(', ')} mono />
            )}
          </dl>
          {sig && sig.status !== 'unsigned' && <SignatureBox sig={sig} />}
        </div>
      </div>
    </div>
  )
}

/** A commit's signature as a message box of its kind (Nova › Dialogs ›
 *  Messages inside): good green, bad red, expired orange, the rest grey. */
function SignatureBox({ sig }: { sig: { status: string; signer: string | null; key: string | null } }) {
  const tone =
    sig.status === 'good' ? { box: 'bg-success-subtle', icon: 'text-success-text', Svg: ShieldCheck }
    : sig.status === 'bad' ? { box: 'bg-danger-subtle', icon: 'text-danger-text', Svg: ShieldAlert }
    : sig.status === 'expired' ? { box: 'bg-warning-subtle', icon: 'text-warning-text', Svg: ShieldOff }
    : { box: 'bg-elevated', icon: 'text-fg-secondary', Svg: ShieldOff }
  const title = `${sig.status.charAt(0).toUpperCase()}${sig.status.slice(1)} signature`
  const detail = [sig.signer, sig.key && `(${sig.key})`].filter(Boolean).join(' ')
  return (
    <div className={`mt-3 inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 ${tone.box}`}>
      <Icon icon={tone.Svg} size={14} className={tone.icon} />
      <div className="min-w-0">
        <p className="text-xs font-medium text-fg leading-4">{title}</p>
        {detail && <p className="mt-0.5 text-[11px] font-medium text-fg-secondary leading-4">{detail}</p>}
      </div>
    </div>
  )
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <>
      <dt className="text-[10px] font-medium text-fg-secondary leading-4">{label}</dt>
      <dd className={`text-[11px] font-medium text-fg leading-4 select-text ${mono ? 'font-mono' : ''}`}>{value}</dd>
    </>
  )
}
