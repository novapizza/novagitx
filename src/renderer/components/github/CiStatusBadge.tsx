import { CircleCheck, CircleX, LoaderCircle, CircleAlert } from 'lucide-react'
import { useCommitStatus } from '@/hooks/useGitHub'
import { Icon } from '@/components/nova/Icon'

interface Props {
  owner: string | null
  repo: string | null
  sha: string
  enabled: boolean
}

/** A commit row's CI status: a bare 14px status tag in its status colour
 *  (Nova › Badges and tags), named by its tooltip. A click opens the checks
 *  on GitHub, a web page, so it shows the pointing hand. Renders nothing
 *  until a state is known. */
export function CiStatusBadge({ owner, repo, sha, enabled }: Props) {
  const { data } = useCommitStatus(owner, repo, sha, enabled)
  if (!data || data.state === 'none') return null

  const meta = {
    success: { icon: CircleCheck, cls: 'text-success-text', tip: 'Passed' },
    failure: { icon: CircleX, cls: 'text-danger-text', tip: 'Failed' },
    pending: { icon: LoaderCircle, cls: 'text-fg-secondary animate-spin', tip: 'Running' },
    error: { icon: CircleAlert, cls: 'text-danger-text', tip: 'Error' },
  }[data.state]
  if (!meta) return null

  return (
    <button
      onClick={(e) => { e.stopPropagation(); if (data.htmlUrl) window.appOS.openExternal(data.htmlUrl) }}
      className="shrink-0 mr-2 flex items-center cursor-pointer"
      data-tip={meta.tip}
      aria-label={`Checks: ${meta.tip}`}
    >
      <Icon icon={meta.icon} size={14} className={meta.cls} />
    </button>
  )
}
