import { useState, type ReactNode } from 'react'
import { X, Github, ArrowLeft } from 'lucide-react'
import { Icon, type IconComponent } from '@/components/nova/Icon'
import { Wait, EmptyState } from '@/components/nova/Feedback'
import { Segmented } from '@/components/nova/Segmented'
import { BUTTON, BARE_ICON_BUTTON } from '@/components/nova/button-classes'
import { GitHubAuthDialog } from './GitHubAuthDialog'

/** A side panel's 52px header (design/STYLEGUIDE.md › Side panels): an
 *  optional back button, the title at the Section rank, its controls, then
 *  a bare close button. */
export function PanelHeader({ title, onBack, onClose, actions }: {
  title: string
  onBack?: () => void
  onClose?: () => void
  actions?: ReactNode
}) {
  return (
    <div className="shrink-0 h-[53px] pb-px edge-b bg-toolbar px-2.5 flex items-center gap-3">
      {onBack && (
        <button onClick={onBack} className={BARE_ICON_BUTTON} data-tip="Back" aria-label="Back">
          <Icon icon={ArrowLeft} size={16} />
        </button>
      )}
      <span className="flex-1 min-w-0 truncate text-sm font-semibold text-fg">{title}</span>
      {actions}
      {onClose && (
        <button onClick={onClose} className={BARE_ICON_BUTTON} data-tip="Close" aria-label="Close panel">
          <Icon icon={X} size={16} />
        </button>
      )}
    </div>
  )
}

/** Side-panel shell: the header, an optional bar under it (a filter), then
 *  the scrolling body on the toolbar layer. `icon` is no longer drawn: a
 *  panel title stands alone. */
export function PanelShell({
  title, onClose, actions, bar, children,
}: {
  title: string
  icon?: ReactNode
  onClose: () => void
  actions?: ReactNode
  /** A bar under the header that doesn't scroll, e.g. the state filter. */
  bar?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="h-full flex flex-col min-h-0 bg-toolbar">
      <PanelHeader title={title} onClose={onClose} actions={actions} />
      {bar && <div className="shrink-0 h-[53px] pb-px edge-b px-2.5 flex items-center">{bar}</div>}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-mac">{children}</div>
    </div>
  )
}

/** Centred text for a state with no list. */
export function PanelMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 h-full px-6 text-center text-xs font-medium text-fg-secondary">
      {children}
    </div>
  )
}

/** A wait, filling the panel. */
export function PanelLoading({ label = 'Loading…' }: { label?: string } = {}) {
  return <Wait label={label} className="h-full" />
}

/** An empty state, filling the panel. */
export function PanelEmpty({ icon, label }: { icon: IconComponent; label: string }) {
  return <EmptyState icon={icon} label={label} className="h-full px-6 text-center" />
}

export function NotSignedIn() {
  const [authOpen, setAuthOpen] = useState(false)
  return (
    <div className="h-full px-6 flex flex-col items-center justify-center gap-3">
      <EmptyState icon={Github} label="Sign in to GitHub to use this panel" className="py-0 text-center" />
      <button onClick={() => setAuthOpen(true)} className={BUTTON}>Sign in…</button>
      <GitHubAuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}

export function NotGitHubRepo() {
  return <PanelEmpty icon={Github} label="This repository's origin isn't on GitHub" />
}

/** Open / closed / all, filling the bar under a panel's header. */
export function StateFilter({
  value, onChange, includeAll = true,
}: {
  value: 'open' | 'closed' | 'all'
  onChange: (v: 'open' | 'closed' | 'all') => void
  includeAll?: boolean
}) {
  const opts: { key: 'open' | 'closed' | 'all'; label: string }[] = [
    { key: 'open', label: 'Open' },
    { key: 'closed', label: 'Closed' },
  ]
  if (includeAll) opts.push({ key: 'all', label: 'All' })
  return <Segmented value={value} onChange={onChange} options={opts} stretch />
}

export type TagTone = 'success' | 'danger' | 'warning' | 'grey'

const TONE: Record<TagTone, { cls: string; style?: React.CSSProperties }> = {
  success: { cls: 'text-success-text', style: { background: 'color-mix(in srgb, var(--color-success-subtle), var(--color-success-text) var(--tag-mix))' } },
  danger: { cls: 'text-danger-text', style: { background: 'color-mix(in srgb, var(--color-danger-subtle), var(--color-danger-text) var(--tag-mix))' } },
  warning: { cls: 'text-warning-text', style: { background: 'color-mix(in srgb, var(--color-warning-subtle), var(--color-warning-text) var(--tag-mix))' } },
  grey: { cls: 'text-fg-secondary bg-elevated ring-1 ring-inset ring-line' },
}

const BARE_TONE: Record<TagTone, string> = {
  success: 'text-success-text',
  danger: 'text-danger-text',
  warning: 'text-warning-text',
  grey: 'text-fg-secondary',
}

/** A state (open, merged, a run's result) as a status tag (Nova › Badges and
 *  tags): on a list row, a 14px icon on a small pill mixed from its status
 *  pair, like FileStatusTag; `bare` elsewhere. Named by its tooltip. A
 *  running state passes `spin` with LoaderCircle (the grey spinner). */
export function StatusTag({ icon, tone, tip, spin, bare }: {
  icon: IconComponent
  tone: TagTone
  tip: string
  spin?: boolean
  bare?: boolean
}) {
  const svg = <Icon icon={icon} size={14} className={spin ? 'animate-spin' : ''} />
  if (bare) {
    return (
      <span className={`shrink-0 inline-flex items-center ${BARE_TONE[tone]}`} data-tip={tip} aria-label={tip}>
        {svg}
      </span>
    )
  }
  const t = TONE[tone]
  return (
    <span className={`h-5 px-1 shrink-0 inline-flex items-center rounded-full ${t.cls}`} style={t.style} data-tip={tip} aria-label={tip}>
      {svg}
    </span>
  )
}
