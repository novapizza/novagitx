import { useState } from 'react'
import { Github, Plus, Check } from 'lucide-react'
import { Avatar } from '@/components/nova/Avatar'
import { Icon } from '@/components/nova/Icon'
import { EmptyState } from '@/components/nova/Feedback'
import { Group, Row, Toggle } from '@/components/nova/SettingsRows'
import { ACCENT_BUTTON, BUTTON, DANGER_BUTTON } from '@/components/nova/button-classes'
import { useGitHubAccounts, useSwitchAccount, useSignOut, useSignOutAll } from '@/hooks/useGitHub'
import { useGitHubStore } from '@/store/githubStore'
import { GitHubAuthDialog } from './GitHubAuthDialog'

/** Settings › GitHub: list, add, switch and sign out of accounts. */
export function GitHubAccountsPanel() {
  const { data } = useGitHubAccounts()
  const switchAccount = useSwitchAccount()
  const signOut = useSignOut()
  const signOutAll = useSignOutAll()
  const showCiBadges = useGitHubStore((s) => s.showCiBadges)
  const setShowCiBadges = useGitHubStore((s) => s.setShowCiBadges)
  const [authOpen, setAuthOpen] = useState(false)

  const accounts = data?.accounts ?? []
  const activeId = data?.activeAccountId ?? null

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-xs text-fg-secondary">
          Sign in to clone your repositories, work with pull requests and issues, and see CI status.
          With several accounts, NovaGitX works as the one in use. Sign-ins are kept encrypted in
          your system keychain.
        </p>

        <Group title="Accounts">
          {accounts.length === 0 && <EmptyState icon={Github} label="No accounts" />}
          {accounts.map((a) => {
            const isActive = a.id === activeId
            return (
              <Row
                key={a.id}
                label={
                  <span className="flex items-center gap-3 min-w-0">
                    <Avatar name={a.login} src={a.avatarUrl} size={32} />
                    <span className="min-w-0 flex flex-col gap-1">
                      <span className="truncate">@{a.login}</span>
                      {a.name && <span className="truncate text-[10px] font-medium text-fg-secondary">{a.name}</span>}
                    </span>
                  </span>
                }
              >
                <div className="shrink-0 flex items-center gap-3">
                  {isActive ? (
                    <button disabled className={BUTTON}>
                      <Icon icon={Check} size={16} />
                      In use
                    </button>
                  ) : (
                    <button onClick={() => switchAccount.mutate(a.id)} className={BUTTON}>
                      Use
                    </button>
                  )}
                  <button onClick={() => signOut.mutate(a.id)} className={DANGER_BUTTON}>
                    Sign out
                  </button>
                </div>
              </Row>
            )
          })}
        </Group>

        <div className="flex items-center gap-3">
          <button onClick={() => setAuthOpen(true)} className={ACCENT_BUTTON}>
            <Icon icon={Plus} size={16} />
            Add account…
          </button>
          {accounts.length > 0 && (
            <button onClick={() => signOutAll.mutate()} className={DANGER_BUTTON}>
              Sign out of all accounts
            </button>
          )}
        </div>
      </div>

      <Group title="Preferences">
        <Row
          label="Show CI status on commits"
          description="Shows each visible commit's checks from GitHub next to its message."
        >
          <Toggle checked={showCiBadges} onChange={setShowCiBadges} label="Show CI status on commits" />
        </Row>
      </Group>

      <GitHubAuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}
