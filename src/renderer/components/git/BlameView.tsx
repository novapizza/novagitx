import { useState } from 'react'
import { X, FileX } from 'lucide-react'
import { useBlame } from '@/hooks/useRepo'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait } from '@/components/nova/Feedback'
import { ICON_BUTTON } from '@/components/nova/button-classes'
import { DIFF_BODY, DIFF_GUTTER } from './diffLook'
import { fullDate } from '@/lib/dates'

const GUTTER_MIN = 120
const GUTTER_MAX = 480
const GUTTER_DEFAULT = 240

interface BlameViewProps {
  repoPath: string | null
  filePath: string
  commitHash?: string | null
  onClose: () => void
  onSelectCommit?: (hash: string) => void
}

/** A file's blame, in the details panel's right pane: who last changed
 *  each line, in the diff look (diffLook.ts). */
export function BlameView({ repoPath, filePath, commitHash, onClose, onSelectCommit }: BlameViewProps) {
  const { data: lines = [], isLoading, error } = useBlame(repoPath, filePath, commitHash)
  const [gutterWidth, setGutterWidth] = useState(GUTTER_DEFAULT)

  function startResize(e: React.MouseEvent) {
    e.preventDefault()
    const startX = e.clientX
    const startW = gutterWidth
    function onMove(ev: MouseEvent) {
      setGutterWidth(Math.min(GUTTER_MAX, Math.max(GUTTER_MIN, startW + ev.clientX - startX)))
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

  // Group consecutive lines with the same hash for visual blocks
  const blocks = new Map<string, { author: string; authorTime: number }>()
  for (const l of lines) {
    if (!blocks.has(l.hash)) blocks.set(l.hash, { author: l.author, authorTime: l.authorTime })
  }

  return (
    <div className="flex flex-col h-full min-w-0 overflow-hidden bg-content">
      <div className="shrink-0 h-10 px-2.5 border-b border-line bg-toolbar flex items-center gap-3">
        <span className="shrink-0 text-xs font-semibold text-fg">Blame</span>
        <span className="flex-1 min-w-0 truncate font-mono text-[11px] text-fg-secondary">{filePath}</span>
        <button onClick={onClose} className={ICON_BUTTON} data-tip="Close" aria-label="Close blame">
          <Icon icon={X} size={16} />
        </button>
      </div>

      {isLoading && <Wait label="Loading blame…" className="flex-1" />}

      {!isLoading && error && (
        <div className="flex-1 p-3">
          <MessageBox
            kind="error"
            title="Couldn't load blame for this file"
            detail={error instanceof Error ? error.message : 'The file may not exist at this commit.'}
          />
        </div>
      )}

      {!isLoading && !error && lines.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 px-6 text-center">
          <Icon icon={FileX} size={24} className="text-fg-tertiary" />
          <p className="text-xs font-medium text-fg-secondary">Nothing to blame</p>
          <p className="text-xs text-fg-secondary">This file doesn't exist at the selected commit, or it is empty.</p>
        </div>
      )}

      {!isLoading && !error && lines.length > 0 && (
        <div className="relative flex-1 min-h-0">
          {/* Drag handle to resize the blame gutter. Pinned to the body (not the scroll
              content) so it stays full-height while the line list scrolls vertically. */}
          <div
            onMouseDown={startResize}
            aria-hidden
            className="absolute top-0 bottom-0 z-10 w-1.5 -ml-0.5 cursor-col-resize"
            style={{ left: gutterWidth }}
          />
          <div className={`h-full overflow-auto ${DIFF_BODY}`}>
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, i) => {
                const prevHash = i > 0 ? lines[i - 1]?.hash : null
                const isNewBlock = line.hash !== prevHash
                const meta = blocks.get(line.hash)
                const date = meta ? fullDate(meta.authorTime) : ''

                return (
                  <tr key={i} className={`hover-overlay ${isNewBlock && i > 0 ? 'border-t border-line-subtle' : ''}`}>
                    {/* Blame gutter */}
                    <td
                      className="select-none px-2 border-r border-line-subtle align-top"
                      style={{ width: gutterWidth, minWidth: gutterWidth, maxWidth: gutterWidth }}
                      onClick={() => onSelectCommit?.(line.hash)}
                    >
                      {isNewBlock && (
                        <div className="flex items-center gap-2 font-sans text-[10px] font-medium">
                          <span className="flex-1 min-w-0 truncate text-fg-secondary">{meta?.author}</span>
                          <span className="shrink-0 text-fg-tertiary tabular-nums">{date}</span>
                        </div>
                      )}
                    </td>
                    {/* Commit hash */}
                    <td
                      className="select-none w-[68px] text-right pr-2 text-fg-tertiary hover:text-fg border-r border-line-subtle align-top"
                      onClick={() => onSelectCommit?.(line.hash)}
                    >
                      {isNewBlock ? line.hash.slice(0, 8) : ''}
                    </td>
                    {/* Line number */}
                    <td className={DIFF_GUTTER}>{line.lineNum}</td>
                    {/* Code */}
                    <td className="pl-2 pr-4 whitespace-pre text-fg">{line.text}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  )
}
