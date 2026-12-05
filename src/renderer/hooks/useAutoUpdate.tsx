import { useEffect, useRef, useState } from 'react'
import { toast, dismissToast } from '@/lib/toast'
import type { UpdateStatus } from '@/api/git'
import { applyStatus, isManual, setManual } from '@/lib/updates'

/**
 * Subscribes to auto-update status from the main process and shows it as
 * toasts (Nova › Toasts, Updates and release notes). Returns the version
 * that's downloaded and waiting, for the update toast with Restart, which
 * App stacks above the other toasts until it's closed.
 *
 * Background checks stay quiet on "up to date" and on errors. A check from
 * the "Check for Updates…" menu item or Settings › About's Check sets a
 * one-shot manual flag (lib/updates.ts) so its result always shows. Every
 * status also goes to lib/updates.ts for About and the new-things dot.
 */
export function useAutoUpdate(): { readyVersion: string | null; dismiss: () => void } {
  const waitToast = useRef<number | null>(null)
  const [readyVersion, setReadyVersion] = useState<string | null>(null)

  useEffect(() => {
    const offManual = window.appOS.onManualUpdateCheck(() => {
      setManual(true)
      waitToast.current = toast('Checking for updates…', { kind: 'progress' })
    })

    const offStatus = window.appOS.onUpdateStatus((status: UpdateStatus) => {
      applyStatus(status)
      const manual = isManual()
      // Any result ends the manual window.
      if (status.state !== 'checking') setManual(false)

      switch (status.state) {
        case 'available':
          waitToast.current = toast(`Downloading NovaGitX ${status.version}…`, { kind: 'progress' })
          break
        case 'downloaded':
          if (waitToast.current !== null) { dismissToast(); waitToast.current = null }
          setReadyVersion(status.version)
          break
        case 'error':
          if (manual) {
            toast("Couldn't check for updates", { kind: 'error', detail: status.message })
          } else if (waitToast.current !== null) {
            // A background download failed: don't leave its wait showing.
            dismissToast()
          }
          waitToast.current = null
          break
        case 'not-available':
          if (manual) toast('NovaGitX is up to date')
          else if (waitToast.current !== null) dismissToast()
          waitToast.current = null
          break
      }
    })

    return () => {
      offManual()
      offStatus()
    }
  }, [])

  return { readyVersion, dismiss: () => setReadyVersion(null) }
}
