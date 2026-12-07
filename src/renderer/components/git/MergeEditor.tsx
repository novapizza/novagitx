import { useEffect, useMemo, useState } from 'react'
import { CircleCheck, CircleAlert, FileCheck } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { useConflictFile, useResolveConflictManual } from '@/hooks/useRepo'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait, EmptyState } from '@/components/nova/Feedback'
import { ACCENT_BUTTON, BUTTON, TEXT_AREA } from '@/components/nova/button-classes'
import { cleanError } from '@/lib/toast'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
  filePath: string | null
}

type Block =
  | { kind: 'context'; lines: string[] }
  | {
      kind: 'conflict'
      oursLabel: string
      theirsLabel: string
      oursLines: string[]
      theirsLines: string[]
    }

/** Split a conflicted file (with `<<<<<<<` / `=======` / `>>>>>>>` markers,
 *  and an optional `|||||||` base section) into context and conflict blocks. */
function parseConflicts(text: string): Block[] {
  const lines = text.split('\n')
  const blocks: Block[] = []
  let ctx: string[] = []
  const flush = () => {
    if (ctx.length) blocks.push({ kind: 'context', lines: ctx })
    ctx = []
  }

  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.startsWith('<<<<<<<')) {
      flush()
      const oursLabel = line.slice(7).trim() || 'Current'
      i++
      const oursLines: string[] = []
      while (i < lines.length && !lines[i].startsWith('|||||||') && !lines[i].startsWith('=======')) {
        oursLines.push(lines[i++])
      }
      // Skip an optional diff3 base section.
      if (i < lines.length && lines[i].startsWith('|||||||')) {
        i++
        while (i < lines.length && !lines[i].startsWith('=======')) i++
      }
      if (i < lines.length && lines[i].startsWith('=======')) i++
      const theirsLines: string[] = []
      while (i < lines.length && !lines[i].startsWith('>>>>>>>')) {
        theirsLines.push(lines[i++])
      }
      const theirsLabel = i < lines.length ? lines[i].slice(7).trim() || 'Incoming' : 'Incoming'
      if (i < lines.length) i++ // consume the >>>>>>> line
      blocks.push({ kind: 'conflict', oursLabel, theirsLabel, oursLines, theirsLines })
    } else {
      ctx.push(line)
      i++
    }
  }
  flush()
  return blocks
}

export function MergeEditor({ open, onOpenChange, repoPath, filePath }: Props) {
  const { data: raw, isLoading } = useConflictFile(repoPath, open ? filePath : null)
  const resolve = useResolveConflictManual(repoPath)
  const [error, setError] = useState<string | null>(null)

  const blocks = useMemo(() => (raw != null ? parseConflicts(raw) : []), [raw])
  const conflictCount = blocks.filter((b) => b.kind === 'conflict').length

  // Per-conflict resolution; index === position in `blocks`. null = unresolved.
  const [resolutions, setResolutions] = useState<Record<number, string[] | null>>({})

  useEffect(() => {
    // Reset whenever a fresh file is parsed.
    const init: Record<number, string[] | null> = {}
    blocks.forEach((b, idx) => {
      if (b.kind === 'conflict') init[idx] = null
    })
    setResolutions(init)
    setError(null)
  }, [blocks])

  const resolvedCount = blocks.filter((b, idx) => b.kind === 'conflict' && resolutions[idx] != null).length
  const allResolved = resolvedCount === conflictCount

  const setResolution = (idx: number, lines: string[]) =>
    setResolutions((r) => ({ ...r, [idx]: lines }))

  function buildResult(): string {
    const out: string[] = []
    blocks.forEach((b, idx) => {
      if (b.kind === 'context') out.push(...b.lines)
      else out.push(...(resolutions[idx] ?? []))
    })
    return out.join('\n')
  }

  async function handleSave() {
    if (!filePath || !allResolved) return
    setError(null)
    try {
      await resolve.mutateAsync({ filePath, content: buildResult() })
      onOpenChange(false)
    } catch (e: any) {
      setError(cleanError(e) ?? 'Git gave no reason')
    }
  }

  // Nova's dialog, as wide as the code needs: the file's text with each
  // conflict as a block (its two sides, the pick, the result).
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[920px] max-h-[88vh]">
        <DialogHeader>
          <DialogTitle>Resolve conflicts</DialogTitle>
          {filePath && <DialogDescription className="font-mono font-medium text-fg truncate">{filePath}</DialogDescription>}
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto rounded-lg border border-line bg-content">
          {isLoading ? (
            <Wait label="Loading file…" />
          ) : conflictCount === 0 ? (
            <EmptyState icon={FileCheck} label="No conflict markers in this file" />
          ) : (
            <div className="font-mono text-[11px] leading-4 select-text">
              {blocks.map((b, idx) =>
                b.kind === 'context' ? (
                  <ContextBlock key={idx} lines={b.lines} />
                ) : (
                  <ConflictBlock
                    key={idx}
                    block={b}
                    resolution={resolutions[idx] ?? null}
                    onChoose={(lines) => setResolution(idx, lines)}
                  />
                ),
              )}
            </div>
          )}
        </div>

        {error && <MessageBox kind="error" title="Couldn't save resolution" detail={error} />}

        <DialogFooter>
          {conflictCount > 0 && (
            <span className={`mr-auto text-[10px] font-medium tabular-nums ${allResolved ? 'text-success-text' : 'text-fg-secondary'}`}>
              {resolvedCount} of {conflictCount} resolved
            </span>
          )}
          <button type="button" onClick={() => onOpenChange(false)} className={BUTTON}>Cancel</button>
          <button
            onClick={handleSave}
            disabled={!allResolved || conflictCount === 0 || resolve.isPending}
            className={ACCENT_BUTTON}
          >
            {resolve.isPending ? 'Saving…' : 'Save and stage'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ContextBlock({ lines }: { lines: string[] }) {
  // Trailing empty element from split() shouldn't render an extra blank row.
  const display = lines.length > 1 && lines[lines.length - 1] === '' ? lines.slice(0, -1) : lines
  if (display.length === 0) return null
  return <div className="px-3 py-1 text-fg-secondary whitespace-pre-wrap break-words">{display.join('\n')}</div>
}

function ConflictBlock({
  block,
  resolution,
  onChoose,
}: {
  block: Extract<Block, { kind: 'conflict' }>
  resolution: string[] | null
  onChoose: (lines: string[]) => void
}) {
  const resolved = resolution != null
  const ours = block.oursLines
  const theirs = block.theirsLines

  const actions: { label: string; lines: string[] }[] = [
    { label: `Ours (${block.oursLabel})`, lines: ours },
    { label: `Theirs (${block.theirsLabel})`, lines: theirs },
    { label: 'Both', lines: [...ours, ...theirs] },
    { label: 'Both, theirs first', lines: [...theirs, ...ours] },
  ]

  return (
    <div className="my-1.5 border-y border-line">
      <div className="px-3 py-2 flex items-center gap-3 bg-toolbar font-sans">
        <Icon icon={resolved ? CircleCheck : CircleAlert} size={14} className={resolved ? 'text-success-text' : 'text-danger-text'} />
        <span className="text-xs font-medium text-fg-secondary">{resolved ? 'Resolved' : 'Conflict'}</span>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
          {actions.map((a) => (
            <button key={a.label} onClick={() => onChoose(a.lines)} className={BUTTON}>
              {a.label}
            </button>
          ))}
        </div>
      </div>

      {/* The two sides next to each other: ours in the removed colour,
          theirs in the added one. */}
      <div className="grid grid-cols-2 divide-x divide-line">
        <pre className="px-3 py-1.5 whitespace-pre-wrap break-words bg-diff-del text-diff-del-text overflow-x-auto">
          {ours.join('\n') || ' '}
        </pre>
        <pre className="px-3 py-1.5 whitespace-pre-wrap break-words bg-diff-add text-diff-add-text overflow-x-auto">
          {theirs.join('\n') || ' '}
        </pre>
      </div>

      <div className="px-3 py-2 bg-toolbar font-sans flex flex-col gap-1.5">
        <label className="text-xs font-medium text-fg-secondary">Result</label>
        <textarea
          value={resolution?.join('\n') ?? ''}
          onChange={(e) => onChoose(e.target.value.split('\n'))}
          placeholder="Pick a side above, or type the merged result"
          spellCheck={false}
          aria-label="Result"
          className={`${TEXT_AREA} w-full min-h-[2.5rem] font-mono leading-4 resize-y`}
          rows={Math.min(8, Math.max(2, (resolution?.length ?? 1)))}
        />
      </div>
    </div>
  )
}
