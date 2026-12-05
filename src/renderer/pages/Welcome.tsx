import { useState } from 'react'
import { FolderOpen, GitMerge, Plus, X, Github } from 'lucide-react'
import { gitApi } from '@/api/git'
import { useRepoStore } from '@/store/repoStore'
import { CloneDialog } from '@/components/git/CloneDialog'
import { GitHubReposDialog } from '@/components/github/GitHubReposDialog'
import { GitHubAuthDialog } from '@/components/github/GitHubAuthDialog'
import { TitleBar } from '@/components/git/TitleBar'
import { BottomBar } from '@/components/nova/BottomBar'
import { Icon } from '@/components/nova/Icon'
import { Avatar } from '@/components/nova/Avatar'
import { ACCENT_BUTTON, BARE_ICON_BUTTON, BUTTON } from '@/components/nova/button-classes'

// Today's app logo (public/logo.png): the Nova icon kit's isn't approved yet
// (Jasper, 2026-12-05; design/STYLEGUIDE.md › Differs).
const logo = `${import.meta.env.BASE_URL}logo.png`

/** No repository open (design/STYLEGUIDE.md › Welcome): the top and bottom
 *  bars, then an empty state with the ways in, and recent repositories as
 *  Nova list rows. */
export default function Welcome() {
  const { setRepo, recentRepos, removeRecent } = useRepoStore()
  const [loading, setLoading] = useState(false)
  const [failedPath, setFailedPath] = useState<string | null>(null)
  const [cloneOpen, setCloneOpen] = useState(false)
  const [ghReposOpen, setGhReposOpen] = useState(false)
  const [ghAuthOpen, setGhAuthOpen] = useState(false)

  async function openRepo() {
    setLoading(true)
    try {
      const info = await gitApi.openRepo()
      if (info) setRepo(info)
    } finally {
      setLoading(false)
    }
  }

  async function initRepo() {
    setLoading(true)
    try {
      const info = await gitApi.initRepo()
      if (info) setRepo(info)
    } finally {
      setLoading(false)
    }
  }

  async function openPath(path: string) {
    setLoading(true)
    setFailedPath(null)
    try {
      const info = await gitApi.getRepoInfo(path)
      setRepo(info)
    } catch {
      setFailedPath(path)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="h-screen overflow-hidden w-full flex flex-col bg-background">
      <TitleBar bare />
      <div className="flex-1 min-h-0 overflow-y-auto bg-content">
        <div className="min-h-full flex items-center justify-center px-6 py-10">
          <div className="w-full max-w-[520px] flex flex-col items-center gap-10">
            <div className="flex flex-col items-center gap-3">
              <img src={logo} alt="" className="w-12 h-12" draggable={false} />
              <h1 className="text-sm font-semibold text-fg">Open a repository</h1>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button onClick={openRepo} disabled={loading} className={ACCENT_BUTTON}>
                  <Icon icon={FolderOpen} size={16} />
                  Open…
                </button>
                <button onClick={() => setCloneOpen(true)} disabled={loading} className={BUTTON}>
                  <Icon icon={GitMerge} size={16} />
                  Clone…
                </button>
                <button onClick={initRepo} disabled={loading} className={BUTTON}>
                  <Icon icon={Plus} size={16} />
                  New…
                </button>
                <button onClick={() => setGhReposOpen(true)} disabled={loading} className={BUTTON}>
                  <Icon icon={Github} size={16} />
                  Clone from GitHub…
                </button>
              </div>
            </div>

            {recentRepos.length > 0 && (
              <div className="w-full">
                <p className="mb-1.5 px-1 text-xs font-medium text-fg-secondary">Recent</p>
                <div className="flex flex-col gap-2">
                  {recentRepos.map((r) => (
                    <div
                      key={r.path}
                      className="hover-overlay h-[52px] pl-2.5 pr-2.5 flex items-center gap-3 rounded-lg bg-toolbar ring-1 ring-inset ring-line"
                    >
                      <button
                        onClick={() => openPath(r.path)}
                        disabled={loading}
                        className="flex-1 min-w-0 h-full flex items-center gap-3 text-left"
                      >
                        <Avatar name={r.name} size={36} square />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11px] font-semibold text-fg truncate">{r.name}</span>
                          <span className={`block mt-1 text-[10px] font-medium truncate ${failedPath === r.path ? 'text-warning-text' : 'text-fg-secondary font-mono'}`}>
                            {failedPath === r.path ? 'Not found, moved or deleted' : r.path}
                          </span>
                        </span>
                      </button>
                      <button
                        onClick={() => removeRecent(r.path)}
                        disabled={loading}
                        data-tip="Remove"
                        aria-label={`Remove ${r.name} from recent`}
                        className={BARE_ICON_BUTTON}
                      >
                        <Icon icon={X} size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <BottomBar />

      <CloneDialog open={cloneOpen} onClose={() => setCloneOpen(false)} />
      <GitHubReposDialog
        open={ghReposOpen}
        onClose={() => setGhReposOpen(false)}
        onRequireSignIn={() => setGhAuthOpen(true)}
      />
      <GitHubAuthDialog open={ghAuthOpen} onClose={() => setGhAuthOpen(false)} />
    </main>
  )
}
