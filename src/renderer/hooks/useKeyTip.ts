import { useShortcutStore } from '@/store/shortcutStore'
import { formatCombo } from '@/lib/keys'

/** A tooltip with the action's current key: "Pull (⇧⌘P)" (Nova › Keyboard
 *  and focus: every action shows its key in its tooltip). Follows the
 *  user's own binding from Settings › Keyboard. */
export function useKeyTip(label: string, shortcutId: string): string {
  const combo = useShortcutStore((s) => s.bindings[shortcutId] ?? s.defs[shortcutId]?.defaultCombo)
  return combo ? `${label} (${formatCombo(combo)})` : label
}
