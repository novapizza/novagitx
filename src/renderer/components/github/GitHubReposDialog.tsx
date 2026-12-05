import { useState } from 'react'
import { Github, Search, Lock, Star, GitFork, LoaderCircle, Download, X } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { gitApi } from '@/api/git'
import { useMyRepos, useGitHubAccounts } from '@/hooks/useGitHub'
import { useRepoStore } from '@/store/repoStore'
import { toast } from '@/lib/toast'
import { describeGitError } from '@/lib/gitError'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait, EmptyState } from '@/components/nova/Feedback'
import { Toggle } from '@/components/nova/SettingsRows'
import { BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import type { GhRepo } from '@/types/github'

interface Props {
  open: boolean
  onClose: () => void
  onRequireSignIn: () => void
}

/** Browse the signed-in user's repos and clone one into a chosen folder. */
export function GitHubReposDialog({ open, onClose, onRequireSignIn }: Props) {
  const { data: accounts } = useGitHubAccounts()
  const signedIn = (accounts?.accounts.length ?? 0) > 0
  const repos = useMyRepos(open && signedIn)
  const { setRepo } = useRepoStore()
  const [query, setQuery] = useState('')
  const [useSsh, setUseSsh] = useState(false)
  const [cloning, setCloning] = useState<number | null>(null)

  const filtered = (repos.data ?? []).filter((r) =>
    r.fullName.toLowerCase().includes(query.toLowerCase()),
  )

  async function clone(repo: GhRepo) {
    const parent = await gitApi.openDirDialog()
    if (!parent) return
    const destination = `${parent}/${repo.name}`
    setCloning(repo.id)
    try {
      const info = await gitApi.cloneRepo(useSsh ? repo.sshUrl : repo.cloneUrl, destination)
      setRepo(info)
      toast(`Cloned ${repo.fullName}`)
      onClose()
    } catch (err) {
      const { description } = describeGitError(err)
      toast(`Couldn't clone ${repo.fullName}`, { kind: 'error', detail: description })
    } finally {
      setCloning(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-[min(560px,calc(100vw-32px))] h-[min(560px,calc(100vh-32px))]">
        <DialogHeader>
          <DialogTitle>GitHub repositories</DialogTitle>
        </DialogHeader>

        {!signedIn ? (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 px-6">
            <EmptyState icon={Github} label="Sign in to GitHub to browse and clone your repositories" className="py-0 text-center" />
            <button onClick={() => { onClose(); onRequireSignIn() }} className={BUTTON}>
              Sign in…
            </button>
          </div>
        ) : (
          <>
            <div className="shrink-0 flex items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Icon icon={Search} size={16} className="absolute left-[7px] top-1/2 -translate-y-1/2 text-fg-tertiary pointer-events-none" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter repositories"
                  aria-label="Filter repositories"
                  className={`${TEXT_FIELD} w-full pl-[30px] ${query ? 'pr-7' : ''}`}
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 inline-flex items-center justify-center rounded-md text-fg-tertiary hover:text-fg"
                    data-tip="Clear"
                    aria-label="Clear"
                  >
                    <Icon icon={X} size={14} />
                  </button>
                )}
              </div>
              <div className="shrink-0 flex items-center gap-2">
                <Toggle checked={useSsh} onChange={setUseSsh} label="Use SSH" />
                <span className="text-xs font-medium text-fg-secondary whitespace-nowrap">Use SSH</span>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-mac rounded-lg bg-toolbar border border-line">
              {repos.isLoading ? (
                <Wait label="Loading repositories…" className="h-full" />
              ) : repos.isError ? (
                <MessageBox kind="error" title="Couldn't load repositories" detail={(repos.error as Error)?.message} className="m-2.5" />
              ) : filtered.length === 0 ? (
                <EmptyState icon={Search} label="No repositories match" className="h-full" />
              ) : (
                <ul className="divide-y divide-line-subtle">
                  {filtered.map((r) => (
                    <li key={r.id} className="min-h-[52px] px-2.5 py-2 flex items-center gap-3">
                      <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                        <div className="min-w-0 flex items-center gap-1.5 text-[11px] font-medium text-fg">
                          <span className="truncate">{r.fullName}</span>
                          {r.private && (
                            <span className="shrink-0 inline-flex text-fg-tertiary" data-tip="Private" aria-label="Private">
                              <Icon icon={Lock} size={14} />
                            </span>
                          )}
                          {r.fork && (
                            <span className="shrink-0 inline-flex text-fg-tertiary" data-tip="Fork" aria-label="Fork">
                              <Icon icon={GitFork} size={14} />
                            </span>
                          )}
                        </div>
                        {r.description && (
                          <div className="text-[11px] font-medium text-fg-secondary truncate">{r.description}</div>
                        )}
                        {(r.language || r.stars > 0) && (
                          <div className="text-[10px] font-medium text-fg-secondary flex items-center gap-3">
                            {r.language && <span>{r.language}</span>}
                            {r.stars > 0 && (
                              <span className="flex items-center gap-1 tabular-nums" aria-label={`${r.stars} stars`}>
                                <Icon icon={Star} size={14} />{r.stars}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => clone(r)}
                        disabled={cloning !== null}
                        className={BUTTON}>
                        {cloning === r.id
                          ? <Icon icon={LoaderCircle} size={16} className="animate-spin" />
                          : <Icon icon={Download} size={16} />}
                        {cloning === r.id ? 'Cloning…' : 'Clone'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        <DialogFooter>
          <button onClick={onClose} className={BUTTON}>Done</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
