import type { DiffLine } from '@/types/git'

/* One look for every diff in the app (design/STYLEGUIDE.md › Details panel):
   the system mono at 11px with 16px lines on content, line numbers in
   fg-tertiary, added and removed lines in the diff roles. Diff text takes a
   selection (design/STYLEGUIDE.md › Differs). */

export const DIFF_BODY = 'font-mono text-[11px] leading-4 select-text bg-content'

export const DIFF_GUTTER = 'select-none w-10 text-right pr-2 text-fg-tertiary tabular-nums border-r border-line-subtle align-top'

/** A hunk header row. */
export const DIFF_HUNK = 'bg-toolbar text-fg-tertiary'

/** The blank side of a split row. */
export const DIFF_FILLER = 'bg-toolbar'

export function lineBg(type: DiffLine['type']): string {
  return type === 'add' ? 'bg-diff-add' : type === 'del' ? 'bg-diff-del' : type === 'hunk' ? DIFF_HUNK : ''
}

export function lineFg(type: DiffLine['type']): string {
  return type === 'add' ? 'text-diff-add-text' : type === 'del' ? 'text-diff-del-text' : type === 'hunk' ? 'text-fg-tertiary' : 'text-fg'
}
