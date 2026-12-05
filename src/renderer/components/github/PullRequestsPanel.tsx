import { useState } from 'react'
import { GitPullRequest, GitPullRequestClosed, GitMerge, Plus, RotateCw, ExternalLink, GitPullRequestDraft } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import {
  usePullRequests, usePullRequestDetail, usePullRequestMutations,
  useGitHubAccounts, useActiveAccountId,
} from '@/hooks/useGitHub'
import { useGitHubStore } from '@/store/githubStore'
import { PanelShell, PanelHeader, PanelLoading, PanelEmpty, NotSignedIn, NotGitHubRepo, StateFilter, StatusTag } from './panelShared'
import { CreatePRDialog } from './CreatePRDialog'
import { Icon } from '@/components/nova/Icon'
import { MessageBox } from '@/components/nova/Feedback'
import { Segmented } from '@/components/nova/Segmented'
import { ACCENT_BUTTON, BUTTON, ICON_BUTTON } from '@/components/nova/button-classes'
import type { GhPullRequest, MergeMethod } from '@/types/github'

interface Props {
  repoPath: string | null
  owner: string | null
  repo: string | null
  isGitHub: boolean
  currentBranch: string | null
  defaultBase: string
  defaultTitle?: string
  onClose: () => void
}

export function PullRequestsPanel(props: Props) {
  const { owner, repo, isGitHub, onClose } = props
  const accountId = useActiveAccountId()
  const { data: accounts } = useGitHubAccounts()
  const [state, setState] = useState<'open' | 'closed' | 'all'>('open')
  const [selected, setSelected] = useState<number | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  const list = usePullRequests(owner, repo, state)
  const qc = useQueryClient()

  const signedIn = (accounts?.accounts.length ?? 0) > 0

  const refresh = () => qc.invalidateQueries({ queryKey: ['gh', accountId, 'prs', owner, repo] })

  if (selected !== null) {
    return (
      <PullRequestDetail
        {...props}
        number={selected}
        onBack={() => setSelected(null)}
      />
    )
  }

  return (
    <PanelShell
      title="Pull requests"
      onClose={onClose}
      bar={signedIn && isGitHub ? <StateFilter value={state} onChange={setState} /> : undefined}
      actions={
        <>
          <button onClick={() => setCreateOpen(true)} className={ICON_BUTTON} data-tip="New" aria-label="New pull request">
            <Icon icon={Plus} size={16} />
          </button>
          <button onClick={refresh} className={ICON_BUTTON} data-tip="Refresh" aria-label="Refresh pull requests">
            <Icon icon={RotateCw} size={16} />
          </button>
        </>
      }
    >
      {!signedIn ? <NotSignedIn />
        : !isGitHub ? <NotGitHubRepo />
        : list.isLoading ? <PanelLoading label="Loading pull requests…" />
        : list.isError ? (
          <MessageBox kind="error" title="Couldn't load pull requests" detail={(list.error as Error)?.message} className="m-2.5" />
        )
        : (list.data?.length ?? 0) === 0 ? (
          <PanelEmpty icon={GitPullRequest} label={state === 'all' ? 'No pull requests' : `No ${state} pull requests`} />
        )
        : (
          <ul>
            {list.data!.map((pr) => (
              <li key={pr.number} className="border-b border-line-subtle">
                <button onClick={() => setSelected(pr.number)}
                  className="hover-overlay w-full min-h-[52px] px-2.5 py-2 flex items-center gap-2.5 text-left">
                  <PrStateIcon pr={pr} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-fg truncate">{pr.title}</div>
                    <div className="text-[11px] font-medium text-fg-secondary truncate">
                      #{pr.number}, {pr.user.login}, {pr.headRef} → {pr.baseRef}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

      <CreatePRDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        repoPath={props.repoPath}
        owner={owner}
        repo={repo}
        currentBranch={props.currentBranch}
        defaultBase={props.defaultBase}
        defaultTitle={props.defaultTitle}
      />
    </PanelShell>
  )
}

function PrStateIcon({ pr, bare }: { pr: GhPullRequest; bare?: boolean }) {
  if (pr.merged) return <StatusTag icon={GitMerge} tone="grey" tip="Merged" bare={bare} />
  if (pr.draft) return <StatusTag icon={GitPullRequestDraft} tone="grey" tip="Draft" bare={bare} />
  if (pr.state === 'open') return <StatusTag icon={GitPullRequest} tone="success" tip="Open" bare={bare} />
  return <StatusTag icon={GitPullRequestClosed} tone="grey" tip="Closed" bare={bare} />
}

const MERGE_METHODS: { key: MergeMethod; label: string }[] = [
  { key: 'merge', label: 'Merge' },
  { key: 'squash', label: 'Squash' },
  { key: 'rebase', label: 'Rebase' },
]

function PullRequestDetail({ owner, repo, number, onBack }: Props & { number: number; onBack: () => void }) {
  const detail = usePullRequestDetail(owner, repo, number)
  const { merge, setState } = usePullRequestMutations(owner, repo)
  const mergeMethod = useGitHubStore((s) => s.lastMergeMethod)
  const setMergeMethod = useGitHubStore((s) => s.setLastMergeMethod)
  const pr = detail.data

  return (
    <div className="h-full flex flex-col min-h-0 bg-toolbar">
      <PanelHeader
        title={`#${number}`}
        onBack={onBack}
        actions={pr && (
          <button onClick={() => window.appOS.openExternal(pr.htmlUrl)} className={`${ICON_BUTTON} cursor-pointer`}
            data-tip="Open" aria-label="Open on GitHub">
            <Icon icon={ExternalLink} size={16} />
          </button>
        )}
      />

      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-mac p-2.5 flex flex-col gap-3">
        {detail.isError ? (
          <MessageBox kind="error" title="Couldn't load pull request" detail={(detail.error as Error)?.message} />
        ) : detail.isLoading || !pr ? <PanelLoading label="Loading pull request…" /> : (
          <>
            <div className="flex items-start gap-2">
              <span className="pt-0.5"><PrStateIcon pr={pr} bare /></span>
              <h2 className="min-w-0 text-sm font-semibold text-fg">{pr.title}</h2>
            </div>
            <p className="text-xs text-fg-secondary">
              {pr.user.login} wants to merge <span className="font-medium text-fg">{pr.headRef}</span> into{' '}
              <span className="font-medium text-fg">{pr.baseRef}</span>
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 items-baseline">
              <Stat label="State" value={pr.merged ? 'Merged' : pr.state === 'open' ? 'Open' : 'Closed'} />
              <Stat label="Files" value={String(pr.changedFiles)} />
              <Stat label="Lines" value={
                <>
                  <span className="text-success-text">+{pr.additions}</span>{' '}
                  <span className="text-danger-text">−{pr.deletions}</span>
                </>
              } />
              <Stat label="Comments" value={String(pr.comments)} />
            </dl>
            {pr.body && (
              <p className="text-xs text-fg-secondary whitespace-pre-wrap break-words border-t border-line-subtle pt-3">
                {pr.body}
              </p>
            )}

            {pr.state === 'open' && !pr.merged && (
              <div className="border-t border-line-subtle pt-3 flex flex-col gap-3">
                <Segmented value={mergeMethod} onChange={setMergeMethod} options={MERGE_METHODS} stretch />
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => merge.mutate({ num: number, method: mergeMethod })}
                    disabled={merge.isPending || pr.mergeable === false}
                    className={ACCENT_BUTTON}>
                    <Icon icon={GitMerge} size={16} />
                    {merge.isPending ? 'Merging…' : 'Merge'}
                  </button>
                  <button
                    onClick={() => setState.mutate({ num: number, state: 'closed' })}
                    disabled={setState.isPending}
                    className={BUTTON}>
                    Close pull request
                  </button>
                </div>
                {pr.mergeable === false && (
                  <MessageBox kind="warning" title="This branch has conflicts" detail="Resolve them before merging." />
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <>
      <dt className="text-[10px] font-medium text-fg-secondary">{label}</dt>
      <dd className="text-[11px] font-medium text-fg tabular-nums">{value}</dd>
    </>
  )
}
