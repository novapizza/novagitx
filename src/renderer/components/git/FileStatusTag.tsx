import { FilePen, FilePlus, FileMinus, FileSymlink, FileQuestion, FileWarning, File } from 'lucide-react'
import { Icon, type IconComponent } from '@/components/nova/Icon'

/* A file's git status on a list row (Nova › Badges and tags › Status tags):
   a 14px icon on a small pill, its pale fill mixed toward its text colour
   (--tag-mix). Modified warning, Added success, Deleted danger; Renamed,
   Untracked and the rest grey (design/STYLEGUIDE.md › Extra colours). Named
   by its tooltip. */

type Tone = 'warning' | 'success' | 'danger' | 'grey'

const KINDS: Record<string, { icon: IconComponent; tip: string; tone: Tone }> = {
  M: { icon: FilePen, tip: 'Modified', tone: 'warning' },
  A: { icon: FilePlus, tip: 'Added', tone: 'success' },
  D: { icon: FileMinus, tip: 'Deleted', tone: 'danger' },
  R: { icon: FileSymlink, tip: 'Renamed', tone: 'grey' },
  C: { icon: FileSymlink, tip: 'Copied', tone: 'grey' },
  U: { icon: FileWarning, tip: 'Conflict', tone: 'danger' },
  '?': { icon: FileQuestion, tip: 'Untracked', tone: 'grey' },
}

const TONE: Record<Tone, { cls: string; style?: React.CSSProperties }> = {
  warning: { cls: 'text-warning-text', style: { background: 'color-mix(in srgb, var(--color-warning-subtle), var(--color-warning-text) var(--tag-mix))' } },
  success: { cls: 'text-success-text', style: { background: 'color-mix(in srgb, var(--color-success-subtle), var(--color-success-text) var(--tag-mix))' } },
  danger: { cls: 'text-danger-text', style: { background: 'color-mix(in srgb, var(--color-danger-subtle), var(--color-danger-text) var(--tag-mix))' } },
  grey: { cls: 'text-fg-secondary bg-elevated ring-1 ring-inset ring-line' },
}

export function FileStatusTag({ status }: { status: string }) {
  const kind = KINDS[status] ?? { icon: File, tip: status || 'Changed', tone: 'grey' as Tone }
  const tone = TONE[kind.tone]
  return (
    <span
      className={`h-5 px-1 shrink-0 inline-flex items-center rounded-full ${tone.cls}`}
      style={tone.style}
      data-tip={kind.tip}
      aria-label={kind.tip}
    >
      <Icon icon={kind.icon} size={14} />
    </span>
  )
}
