import { Github, Plus, Check, Settings } from 'lucide-react'
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { Avatar } from '@/components/nova/Avatar'
import { Icon } from '@/components/nova/Icon'
import { ICON_BUTTON } from '@/components/nova/button-classes'
import { MenuOpenStrip } from '@/components/git/TitleBar'
import { useGitHubAccounts, useSwitchAccount } from '@/hooks/useGitHub'

interface Props {
  onAddAccount: () => void
  onManage: () => void
}

/** Top bar control: the active GitHub account's picture; its menu switches
 *  between accounts. Signed out, it's a GitHub button that signs in. */
export function AccountSwitcher({ onAddAccount, onManage }: Props) {
  const { data } = useGitHubAccounts()
  const switchAccount = useSwitchAccount()

  const accounts = data?.accounts ?? []
  const activeId = data?.activeAccountId ?? null
  const active = accounts.find((a) => a.id === activeId) ?? null

  if (accounts.length === 0) {
    return (
      <button onClick={onAddAccount} className={ICON_BUTTON} data-tip="Sign in" aria-label="Sign in to GitHub">
        <Icon icon={Github} size={16} />
      </button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={`${ICON_BUTTON} group/on relative`} data-tip="Account" aria-label={`GitHub account: ${active?.login ?? 'none'}`}>
          <Avatar name={active?.login ?? '?'} src={active?.avatarUrl} size={20} />
          <MenuOpenStrip />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-[220px]">
        <DropdownMenuLabel>GitHub accounts</DropdownMenuLabel>
        {accounts.map((a) => (
          <DropdownMenuItem
            key={a.id}
            onClick={() => { if (a.id !== activeId) switchAccount.mutate(a.id) }}
          >
            <Avatar name={a.login} src={a.avatarUrl} size={20} />
            <span className="truncate">{a.login}</span>
            {a.name && <span className="truncate text-fg-tertiary">{a.name}</span>}
            {a.id === activeId && <Icon icon={Check} size={16} className="ml-auto" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={Plus} onClick={onAddAccount}>Add account…</DropdownMenuItem>
        <DropdownMenuItem icon={Settings} onClick={onManage}>Manage accounts…</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
