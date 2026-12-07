export type Combo = string

const isMac = () =>
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

const MOD_KEYS = new Set(['Control', 'Meta', 'Shift', 'Alt', 'OS', 'Hyper', 'Super'])

export function eventToCombo(e: KeyboardEvent): Combo | null {
  if (MOD_KEYS.has(e.key)) return null
  const parts: string[] = []
  if (e.ctrlKey || e.metaKey) parts.push('Mod')
  if (e.altKey) parts.push('Alt')
  if (e.shiftKey) parts.push('Shift')
  let k = e.key
  if (k === ' ') k = 'Space'
  else if (k.length === 1) k = k.toUpperCase()
  parts.push(k)
  return parts.join('+')
}

export function formatCombo(c: Combo): string {
  if (!c) return ''
  if (isMac()) {
    // Apple's order: ⌥ ⇧ ⌘, then the key ("⇧⌘P").
    const parts = c.split('+')
    const key = parts.pop() ?? ''
    const mods = ['Alt', 'Shift', 'Mod'].filter((m) => parts.includes(m))
    const sym: Record<string, string> = { Mod: '⌘', Shift: '⇧', Alt: '⌥' }
    return mods.map((m) => sym[m]).join('') + key.replace('Enter', '↵')
  }
  return c.replaceAll('Mod', 'Ctrl').replaceAll('+', ' + ')
}

/** A combo as separate key caps (Nova › Keyboard and focus › Key caps):
 *  macOS symbols in Apple's order (⌥ ⇧ ⌘, then the key), Windows words. */
export function comboParts(c: Combo): string[] {
  if (!c) return []
  const parts = c.split('+')
  const key = parts.pop() ?? ''
  if (isMac()) {
    const sym: Record<string, string> = { Mod: '⌘', Shift: '⇧', Alt: '⌥' }
    return [...['Alt', 'Shift', 'Mod'].filter((m) => parts.includes(m)).map((m) => sym[m]), key.replace('Enter', '↵')]
  }
  const word: Record<string, string> = { Mod: 'Ctrl', Shift: 'Shift', Alt: 'Alt' }
  return [...['Mod', 'Alt', 'Shift'].filter((m) => parts.includes(m)).map((m) => word[m]), key]
}

export function isEditableTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if ((el as HTMLElement).isContentEditable) return true
  return false
}
