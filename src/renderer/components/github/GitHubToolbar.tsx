import { GitPullRequest, CircleDot, Play } from 'lucide-react'
import { useGitHubStore, type GitHubPanel } from '@/store/githubStore'
import { AccountSwitcher } from './AccountSwitcher'
import { Icon, type IconComponent } from '@/components/nova/Icon'
import { ICON_BUTTON } from '@/components/nova/button-classes'
import { OnStrip } from '@/components/nova/OnStrip'

interface Props {
  onAddAccount: () => void
  onManageAccounts: () => void
}

/** The top bar's GitHub group: account, then the Pull requests, Issues and
 *  Actions panel toggles. An open panel's toggle shows the on strip. */
export function GitHubToolbar({ onAddAccount, onManageAccounts }: Props) {
  const panel = useGitHubStore((s) => s.panel)
  const togglePanel = useGitHubStore((s) => s.togglePanel)
  const isMac = window.appOS.platform === 'darwin'

  return (
    <div className={`flex items-center gap-3 ${isMac ? '' : 'flex-row-reverse'}`}>
      <AccountSwitcher onAddAccount={onAddAccount} onManage={onManageAccounts} />
      <Toggle icon={GitPullRequest} tip="Pull requests" name="pull-requests" active={panel} onToggle={togglePanel} />
      <Toggle icon={CircleDot} tip="Issues" name="issues" active={panel} onToggle={togglePanel} />
      <Toggle icon={Play} tip="Actions" name="actions" active={panel} onToggle={togglePanel} />
    </div>
  )
}

function Toggle({ icon, tip, name, active, onToggle }: {
  icon: IconComponent
  tip: string
  name: Exclude<GitHubPanel, null>
  active: GitHubPanel
  onToggle: (p: Exclude<GitHubPanel, null>) => void
}) {
  const on = active === name
  return (
    <button
      onClick={() => onToggle(name)}
      className={`${ICON_BUTTON} group/on relative`}
      data-tip={tip}
      aria-label={tip}
      aria-pressed={on}
    >
      <Icon icon={icon} size={16} />
      {on && <OnStrip />}
    </button>
  )
}
