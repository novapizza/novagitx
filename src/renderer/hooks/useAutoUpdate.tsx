import { useEffect, useRef, useState } from 'react'
import { toast, dismissToast } from '@/lib/toast'
import type { UpdateStatus } from '@/api/git'

/**
 * Subscribes to auto-update status from the main process and shows it as
 * toasts (Nova › Toasts, Updates and release notes). Returns the version
 * that's downloaded and waiting, for the update toast with Restart, which
 * App stacks above the other toasts until it's closed.
 *
 * Background checks stay quiet on "up to date" and on errors. A check from
 * the "Check for Updates…" menu item sets a one-shot manual flag (via
 * `onManualUpdateCheck`) so its result always shows.
 */
export function useAutoUpdate(): { readyVersion: string | null; dismiss: () => void } {
  const manualRef = useRef(false)
  const waitToast = useRef<number | null>(null)
  const [readyVersion, setReadyVersion] = useState<string | null>(null)

  useEffect(() => {
    const offManual = window.appOS.onManualUpdateCheck(() => {
      manualRef.current = true
      waitToast.current = toast('Checking for updates…', { kind: 'progress' })
    })

    const offStatus = window.appOS.onUpdateStatus((status: UpdateStatus) => {
      const manual = manualRef.current
      // Any result ends the manual window.
      if (status.state !== 'checking') manualRef.current = false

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
