import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Copy, Check, ExternalLink, LoaderCircle } from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait } from '@/components/nova/Feedback'
import { ACCENT_BUTTON, BUTTON } from '@/components/nova/button-classes'
import { githubApi } from '@/api/github'
import { toast } from '@/lib/toast'
import { describeGitError } from '@/lib/gitError'
import type { DeviceCodeResponse, AuthStatus } from '@/types/github'

interface Props {
  open: boolean
  onClose: () => void
}

/**
 * OAuth Device Flow dialog. Adds a new account on success; existing accounts are
 * untouched, so this doubles as the "Add account" entry point.
 */
export function GitHubAuthDialog({ open, onClose }: Props) {
  const qc = useQueryClient()
  const [device, setDevice] = useState<DeviceCodeResponse | null>(null)
  const [status, setStatus] = useState<AuthStatus | null>(null)
  const [starting, setStarting] = useState(false)
  const [copied, setCopied] = useState(false)
  const unsub = useRef<(() => void) | null>(null)

  // onClose is passed as an inline arrow by callers, so its identity changes on
  // every parent render. Keep it in a ref so the auth effect below depends only on
  // `open`. Otherwise a parent re-render (the repo view polls every few seconds)
  // would tear down the in-flight poll and request a fresh device code, abandoning
  // the code the user just authorized ("Waiting for authorization…" forever).
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Begin the flow whenever the dialog opens; clean up the poll on close.
  useEffect(() => {
    if (!open) return
    let cancelled = false
    setStatus(null)
    setDevice(null)
    setStarting(true)

    unsub.current = githubApi.onAuthStatus((s) => setStatus(s))

    githubApi
      .startDeviceFlow()
      .then((d) => {
        if (cancelled) return
        setDevice(d)
        setStarting(false)
        return githubApi.pollForToken(d.deviceCode, d.interval)
      })
      .then((account) => {
        if (cancelled || !account) return
        qc.invalidateQueries({ queryKey: ['gh', 'accounts'] })
        toast(`Signed in to GitHub as @${account.login}`)
        onCloseRef.current()
      })
      .catch((err) => {
        if (cancelled) return
        setStarting(false)
        const { description } = describeGitError(err)
        toast("Couldn't sign in to GitHub", { kind: 'error', detail: description })
        onCloseRef.current()
      })

    return () => {
      cancelled = true
      githubApi.cancelAuth()
      unsub.current?.()
      unsub.current = null
    }
  }, [open, qc])

  const copyCode = () => {
    if (!device) return
    navigator.clipboard.writeText(device.userCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const openVerify = () => {
    if (device) window.appOS.openExternal(device.verificationUri)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-[min(420px,calc(100vw-32px))]">
        <DialogHeader>
          <DialogTitle>Sign in to GitHub</DialogTitle>
          {device && !starting && (
            <DialogDescription>
              Enter this code at{' '}
              <span
                role="link"
                tabIndex={0}
                onClick={openVerify}
                onKeyDown={(e) => { if (e.key === 'Enter') openVerify() }}
                className="text-fg underline decoration-line-strong hover:decoration-fg cursor-pointer"
              >
                github.com/login/device
              </span>{' '}
              to let NovaGitX use your account. This window updates when you approve.
            </DialogDescription>
          )}
        </DialogHeader>

        {starting || !device ? (
          <Wait label="Requesting a code…" />
        ) : (
          <>
            <div className="rounded-lg bg-toolbar border border-line py-4 flex items-center justify-center">
              <code className="font-mono text-[21px] font-semibold tracking-[0.2em] text-fg select-text">
                {device.userCode}
              </code>
            </div>
            <StatusLine status={status} />
          </>
        )}

        <DialogFooter>
          <button type="button" onClick={onClose} className={BUTTON}>
            Cancel
          </button>
          <button type="button" onClick={copyCode} disabled={!device || starting} className={BUTTON}>
            <Icon icon={copied ? Check : Copy} size={16} />
            {copied ? 'Copied' : 'Copy code'}
          </button>
          <button type="button" onClick={openVerify} disabled={!device || starting} className={`${ACCENT_BUTTON} enabled:cursor-pointer`}>
            <Icon icon={ExternalLink} size={16} />
            Open GitHub
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function StatusLine({ status }: { status: AuthStatus | null }) {
  switch (status?.kind) {
    case 'authorized':
      return (
        <p className="flex items-center gap-2 text-xs font-medium text-fg-secondary">
          <Icon icon={Check} size={14} className="text-success-text" /> Authorized, signing in…
        </p>
      )
    case 'expired':
      return <MessageBox kind="error" title="The code expired" detail="Cancel and sign in again." />
    case 'denied':
      return <MessageBox kind="error" title="Authorization denied" />
    case 'error':
      return <MessageBox kind="error" title="Couldn't sign in" detail={status.message} />
    default:
      return (
        <p className="flex items-center gap-2 text-xs font-medium text-fg-secondary">
          <Icon icon={LoaderCircle} size={14} className="animate-spin" /> Waiting for authorization…
        </p>
      )
  }
}
