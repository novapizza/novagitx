import { useSyncExternalStore } from 'react'
import type { UpdateStatus } from '@/api/git'

/* The update state for Settings › About and the new-things dot (Nova ›
   Updates and release notes). hooks/useAutoUpdate.tsx feeds it from main's
   status pushes. The updater still downloads on its own and installs on
   quit (design/STYLEGUIDE.md › Differs); About shows where it is, offers a
   check and Restart. */

export type UpdateState =
  | { phase: 'idle' }
  | { phase: 'checking' }
  | { phase: 'latest' }
  | { phase: 'downloading'; version: string }
  | { phase: 'ready'; version: string }

let state: UpdateState = { phase: 'idle' }
/** A check the user asked for (the menu bar's Check for Updates…, About's
 *  Check): its result always shows as a toast. */
let manual = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

export function setManual(v: boolean) { manual = v }
export function isManual() { return manual }

/** Fold a status from main into the state. A failed check leaves the last
 *  known state, so a newer version found earlier stays offered. */
export function applyStatus(s: UpdateStatus) {
  const prev = state
  if (s.state === 'checking') state = prev.phase === 'ready' || prev.phase === 'downloading' ? prev : { phase: 'checking' }
  else if (s.state === 'not-available') state = { phase: 'latest' }
  else if (s.state === 'available') state = { phase: 'downloading', version: s.version }
  else if (s.state === 'downloaded') state = { phase: 'ready', version: s.version }
  else if (s.state === 'error' && prev.phase === 'checking') state = { phase: 'idle' }
  if (state !== prev) emit()
}

/** Check now, as the menu bar's item does: the result shows as a toast. */
export function checkNow() {
  manual = true
  if (state.phase !== 'ready' && state.phase !== 'downloading') { state = { phase: 'checking' }; emit() }
  void window.appOS.checkForUpdates()
}

export function useUpdateState(): UpdateState {
  return useSyncExternalStore(subscribe, () => state)
}
