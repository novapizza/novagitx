import { useState } from 'react'
import { CircleDot, CircleCheck, Plus, RotateCw, ExternalLink, Send, LoaderCircle } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import {
  useIssues, useIssueComments, useIssueMutations,
  useGitHubAccounts, useActiveAccountId,
} from '@/hooks/useGitHub'
import { PanelShell, PanelHeader, PanelLoading, PanelEmpty, NotSignedIn, NotGitHubRepo, StateFilter, StatusTag } from './panelShared'
import { CreateIssueDialog } from './CreateIssueDialog'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait } from '@/components/nova/Feedback'
import { ACCENT_ICON_BUTTON, BUTTON, ICON_BUTTON, TEXT_AREA } from '@/components/nova/button-classes'

interface Props {
  owner: string | null
  repo: string | null
  isGitHub: boolean
  onClose: () => void
}

export function IssuesPanel({ owner, repo, isGitHub, onClose }: Props) {
  const accountId = useActiveAccountId()
  const { data: accounts } = useGitHubAccounts()
  const [state, setState] = useState<'open' | 'closed' | 'all'>('open')
  const [selected, setSelected] = useState<number | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const list = useIssues(owner, repo, state)
  const qc = useQueryClient()

  const signedIn = (accounts?.accounts.length ?? 0) > 0
  const refresh = () => qc.invalidateQueries({ queryKey: ['gh', accountId, 'issues', owner, repo] })

  if (selected !== null) {
    return <IssueDetail owner={owner} repo={repo} number={selected} onBack={() => setSelected(null)} />
  }

  return (
    <PanelShell
      title="Issues"
      onClose={onClose}
      bar={signedIn && isGitHub ? <StateFilter value={state} onChange={setState} /> : undefined}
      actions={
        <>
          <button onClick={() => setCreateOpen(true)} className={ICON_BUTTON} data-tip="New" aria-label="New issue">
            <Icon icon={Plus} size={16} />
          </button>
          <button onClick={refresh} className={ICON_BUTTON} data-tip="Refresh" aria-label="Refresh issues">
            <Icon icon={RotateCw} size={16} />
          </button>
        </>
      }
    >
      {!signedIn ? <NotSignedIn />
        : !isGitHub ? <NotGitHubRepo />
        : list.isLoading ? <PanelLoading label="Loading issues…" />
        : list.isError ? (
          <MessageBox kind="error" title="Couldn't load issues" detail={(list.error as Error)?.message} className="m-2.5" />
        )
        : (list.data?.length ?? 0) === 0 ? (
          <PanelEmpty icon={CircleDot} label={state === 'all' ? 'No issues' : `No ${state} issues`} />
        )
        : (
          <ul>
            {list.data!.map((iss) => (
              <li key={iss.number} className="border-b border-line-subtle">
                <button onClick={() => setSelected(iss.number)}
                  className="hover-overlay w-full min-h-[52px] px-2.5 py-2 flex items-center gap-2.5 text-left">
                  <IssueStateTag open={iss.state === 'open'} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-fg truncate">{iss.title}</div>
                    <div className="text-[11px] font-medium text-fg-secondary truncate">
                      #{iss.number}, {iss.user.login}
                      {iss.comments > 0 && `, ${iss.comments} comment${iss.comments === 1 ? '' : 's'}`}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

      <CreateIssueDialog open={createOpen} onClose={() => setCreateOpen(false)} owner={owner} repo={repo} />
    </PanelShell>
  )
}

function IssueStateTag({ open, bare }: { open: boolean; bare?: boolean }) {
  return open
    ? <StatusTag icon={CircleDot} tone="success" tip="Open" bare={bare} />
    : <StatusTag icon={CircleCheck} tone="grey" tip="Closed" bare={bare} />
}

function IssueDetail({ owner, repo, number, onBack }: { owner: string | null; repo: string | null; number: number; onBack: () => void }) {
  const detail = useIssues(owner, repo, 'all') // reuse list cache; fallback below fetches single
  const issue = detail.data?.find((i) => i.number === number)
  const comments = useIssueComments(owner, repo, number)
  const { setState, comment } = useIssueMutations(owner, repo)
  const [draft, setDraft] = useState('')

  return (
    <div className="h-full flex flex-col min-h-0 bg-toolbar">
      <PanelHeader
        title={`#${number}`}
        onBack={onBack}
        actions={issue && (
          <button onClick={() => window.appOS.openExternal(issue.htmlUrl)} className={`${ICON_BUTTON} cursor-pointer`}
            data-tip="Open" aria-label="Open on GitHub">
            <Icon icon={ExternalLink} size={16} />
          </button>
        )}
      />

      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-mac p-2.5 flex flex-col gap-3">
        {detail.isError ? (
          <MessageBox kind="error" title="Couldn't load issue" detail={(detail.error as Error)?.message} />
        ) : !issue ? <PanelLoading label="Loading issue…" /> : (
          <>
            <div className="flex items-start gap-2">
              <span className="pt-0.5"><IssueStateTag open={issue.state === 'open'} bare /></span>
              <h2 className="min-w-0 text-sm font-semibold text-fg">{issue.title}</h2>
            </div>
            <p className="text-[10px] font-medium text-fg-secondary">
              {issue.user.login}, {issue.state}
            </p>
            {issue.body && (
              <p className="text-xs text-fg-secondary whitespace-pre-wrap break-words border-t border-line-subtle pt-3">{issue.body}</p>
            )}

            <div className="border-t border-line-subtle pt-3 flex flex-col gap-3">
              {comments.isLoading ? <Wait label="Loading comments…" />
                : comments.isError ? (
                  <MessageBox kind="error" title="Couldn't load comments" detail={(comments.error as Error)?.message} />
                )
                : (comments.data?.length ?? 0) === 0 ? null
                : comments.data!.map((c) => (
                  <div key={c.id} className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-fg">{c.user.login}</span>
                    <p className="text-xs text-fg-secondary whitespace-pre-wrap break-words">{c.body}</p>
                  </div>
                ))}
            </div>
          </>
        )}
      </div>

      {issue && (
        <div className="shrink-0 edge-t pt-px">
          <div className="p-2.5 flex flex-col gap-3">
            <div className="flex items-end gap-2">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Add a comment"
                aria-label="Comment"
                rows={2}
                className={`${TEXT_AREA} flex-1 min-w-0 scrollbar-mac`}
              />
              <button
                onClick={() => { if (draft.trim()) { comment.mutate({ num: number, body: draft.trim() }); setDraft('') } }}
                disabled={!draft.trim() || comment.isPending}
                className={ACCENT_ICON_BUTTON}
                data-tip="Send"
                aria-label="Send comment">
                {comment.isPending
                  ? <Icon icon={LoaderCircle} size={16} className="animate-spin" />
                  : <Icon icon={Send} size={16} />}
              </button>
            </div>
            <div>
              <button
                onClick={() => setState.mutate({ num: number, state: issue.state === 'open' ? 'closed' : 'open' })}
                disabled={setState.isPending}
                className={BUTTON}>
                {issue.state === 'open' ? 'Close issue' : 'Reopen issue'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
