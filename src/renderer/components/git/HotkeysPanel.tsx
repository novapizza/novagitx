import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Keyboard, ChevronDown, ChevronRight, RotateCcw } from 'lucide-react'
import { useShortcutStore } from '@/store/shortcutStore'
import { comboParts, eventToCombo, formatCombo } from '@/lib/keys'
import { Group, Row } from '@/components/nova/SettingsRows'
import { EmptyState } from '@/components/nova/Feedback'
import { OnStrip } from '@/components/nova/OnStrip'
import { ICON_BUTTON } from '@/components/nova/button-classes'
import { Icon } from '@/components/nova/Icon'

/** Settings › Keyboard, built like Lumia's Hotkeys (Nova › Settings ›
 *  Recording a shortcut): a folded group per kind of action, each row its
 *  key caps. A click on the caps records: they turn into a framed button in
 *  the on state reading "Press keys"; Esc or a press anywhere else cancels.
 *  A key already in use is refused with a red line under the groups. A
 *  changed row gets a reset button left of its keys. */
export function HotkeysPanel() {
  const defs = useShortcutStore((s) => s.defs)
  const bindings = useShortcutStore((s) => s.bindings)
  const rebind = useShortcutStore((s) => s.rebind)
  const reset = useShortcutStore((s) => s.reset)

  const [recording, setRecording] = useState<string | null>(null)
  const [error, setError] = useState('')

  const groups = useMemo(() => {
    const out: Record<string, typeof defs[string][]> = {}
    for (const d of Object.values(defs)) {
      const g = d.group ?? 'General'
      ;(out[g] ||= []).push(d)
    }
    for (const g of Object.values(out)) g.sort((a, b) => a.label.localeCompare(b.label))
    return Object.entries(out).sort(([a], [b]) => a.localeCompare(b))
  }, [defs])

  useEffect(() => {
    if (!recording) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setRecording(null)
        return
      }
      const combo = eventToCombo(e)
      if (!combo) return
      e.preventDefault()
      e.stopPropagation()
      const c = rebind(recording, combo)
      if (c) {
        setError(`${formatCombo(combo)} is used by ${defs[c]?.label ?? c}. Change that one first.`)
      } else {
        setError('')
        setRecording(null)
      }
    }
    // A press anywhere else cancels.
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('[data-recording]')) setRecording(null)
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerdown', onDown, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', onDown, true)
    }
  }, [recording, rebind, defs])

  if (Object.keys(defs).length === 0) {
    return <EmptyState icon={Keyboard} label="No shortcuts yet" />
  }

  return (
    <>
      {groups.map(([group, list]) => (
        <FoldGroup key={group} title={group}>
          {list.map((d) => {
            const current = bindings[d.id] ?? d.defaultCombo
            const isOverride = !!bindings[d.id] && bindings[d.id] !== d.defaultCombo
            const isRec = recording === d.id
            return (
              <Row key={d.id} label={d.label}>
                <div className="flex items-center gap-2 shrink-0">
                  {isOverride && !isRec && (
                    <button onClick={() => reset(d.id)} className={ICON_BUTTON} data-tip="Reset" aria-label={`Reset ${d.label} to ${formatCombo(d.defaultCombo)}`}>
                      <Icon icon={RotateCcw} size={16} />
                    </button>
                  )}
                  {isRec ? (
                    <button
                      data-recording
                      onClick={() => setRecording(null)}
                      className="group/on relative h-8 px-2.5 inline-flex items-center rounded-lg bg-elevated border border-line text-xs font-medium text-fg hover:bg-elevated-hover"
                      data-tip="Esc cancels"
                      aria-pressed
                      aria-label={`Recording a shortcut for ${d.label}`}
                    >
                      Press keys
                      <OnStrip />
                    </button>
                  ) : (
                    <button
                      onClick={() => { setError(''); setRecording(d.id) }}
                      className="group/keys flex items-center gap-1 rounded-md"
                      aria-label={`Change ${d.label}, now ${comboParts(current).join(' ')}`}
                    >
                      {comboParts(current).map((k, i) => (
                        <kbd
                          key={i}
                          className="min-w-8 h-8 px-2 inline-flex items-center justify-center rounded-lg bg-elevated border border-line font-sans text-xs font-medium text-fg-secondary tabular-nums group-hover/keys:bg-elevated-hover group-hover/keys:text-fg"
                        >
                          {k}
                        </kbd>
                      ))}
                    </button>
                  )}
                </div>
              </Row>
            )
          })}
        </FoldGroup>
      ))}
      {error && <p className="px-1 text-xs text-danger-text">{error}</p>}
    </>
  )
}

/** A captioned group whose caption folds it, like Lumia's hotkey groups.
 *  Starts folded on every visit; not remembered. */
function FoldGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`${open ? 'mb-1.5 ' : ''}px-1 flex items-center gap-1 text-xs font-medium text-fg-secondary hover:text-fg`}
      >
        <Icon icon={open ? ChevronDown : ChevronRight} size={14} />
        {title}
      </button>
      {open && <Group>{children}</Group>}
    </div>
  )
}
