import { useState } from 'react'
import { Play, RotateCw, ExternalLink, CircleCheck, CircleX, CircleDot, Clock, CircleMinus, LoaderCircle } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useWorkflowRuns, useRunJobs, useRerunWorkflow, useGitHubAccounts, useActiveAccountId } from '@/hooks/useGitHub'
import { PanelShell, PanelHeader, PanelLoading, PanelEmpty, NotSignedIn, NotGitHubRepo, StatusTag, type TagTone } from './panelShared'
import { Icon, type IconComponent } from '@/components/nova/Icon'
import { MessageBox, Wait, EmptyState } from '@/components/nova/Feedback'
import { BARE_ICON_BUTTON, ICON_BUTTON } from '@/components/nova/button-classes'
import type { GhWorkflowRun, GhRunStatus, GhRunConclusion } from '@/types/github'

interface Props {
  owner: string | null
  repo: string | null
  isGitHub: boolean
  onClose: () => void
}

export function ActionsPanel({ owner, repo, isGitHub, onClose }: Props) {
  const accountId = useActiveAccountId()
  const { data: accounts } = useGitHubAccounts()
  const runs = useWorkflowRuns(owner, repo)
  const rerun = useRerunWorkflow(owner, repo)
  const qc = useQueryClient()
  const [selected, setSelected] = useState<GhWorkflowRun | null>(null)

  const signedIn = (accounts?.accounts.length ?? 0) > 0

  if (selected) {
    return <RunDetail owner={owner} repo={repo} run={selected} onBack={() => setSelected(null)} />
  }

  return (
    <PanelShell
      title="Actions"
      onClose={onClose}
      actions={
        <button onClick={() => qc.invalidateQueries({ queryKey: ['gh', accountId, 'runs', owner, repo] })}
          className={ICON_BUTTON} data-tip="Refresh" aria-label="Refresh workflow runs">
          <Icon icon={RotateCw} size={16} />
        </button>
      }
    >
      {!signedIn ? <NotSignedIn />
        : !isGitHub ? <NotGitHubRepo />
        : runs.isLoading ? <PanelLoading label="Loading workflow runs…" />
        : runs.isError ? (
          <MessageBox kind="error" title="Couldn't load workflow runs" detail={(runs.error as Error)?.message} className="m-2.5" />
        )
        : (runs.data?.length ?? 0) === 0 ? <PanelEmpty icon={Play} label="No workflow runs" />
        : (
          <ul>
            {runs.data!.map((run) => (
              <li key={run.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelected(run)}
                onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSelected(run) } }}
                className="group/row hover-overlay min-h-[52px] pl-2.5 pr-1.5 py-2 flex items-center gap-2.5 border-b border-line-subtle">
                <StatusIcon status={run.status} conclusion={run.conclusion} />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium text-fg truncate">{run.displayTitle || run.name}</div>
                  <div className="text-[11px] font-medium text-fg-secondary truncate">
                    {run.name} #{run.runNumber}, {run.headBranch}, {run.event}
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-1 invisible group-hover/row:visible group-focus-within/row:visible">
                  {run.status === 'completed' && (
                    <button onClick={(e) => { e.stopPropagation(); rerun.mutate(run.id) }}
                      className={BARE_ICON_BUTTON} data-tip="Re-run" aria-label="Re-run workflow">
                      <Icon icon={RotateCw} size={16} />
                    </button>
                  )}
                  <button onClick={(e) => { e.stopPropagation(); window.appOS.openExternal(run.htmlUrl) }}
                    className={`${BARE_ICON_BUTTON} cursor-pointer`} data-tip="Open" aria-label="Open run on GitHub">
                    <Icon icon={ExternalLink} size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
    </PanelShell>
  )
}

function RunDetail({ owner, repo, run, onBack }: { owner: string | null; repo: string | null; run: GhWorkflowRun; onBack: () => void }) {
  const jobs = useRunJobs(owner, repo, run.id)

  return (
    <div className="h-full flex flex-col min-h-0 bg-toolbar">
      <PanelHeader
        title={`#${run.runNumber}`}
        onBack={onBack}
        actions={
          <button onClick={() => window.appOS.openExternal(run.htmlUrl)} className={`${ICON_BUTTON} cursor-pointer`}
            data-tip="Open" aria-label="Open run on GitHub">
            <Icon icon={ExternalLink} size={16} />
          </button>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 flex flex-col gap-3">
        <div className="flex items-start gap-2">
          <span className="pt-0.5"><StatusIcon status={run.status} conclusion={run.conclusion} small /></span>
          <div className="min-w-0 flex flex-col gap-1">
            <h2 className="text-sm font-semibold text-fg">{run.displayTitle || run.name}</h2>
            <div className="text-[10px] font-medium text-fg-secondary">
              {run.name} #{run.runNumber}, {run.headBranch}, {run.event}
            </div>
          </div>
        </div>

        <div className="border-t border-line-subtle pt-3 flex flex-col gap-1.5">
          <p className="px-1 text-xs font-medium text-fg-secondary">Jobs</p>
          {jobs.isLoading ? <Wait label="Loading jobs…" />
            : jobs.isError ? (
              <MessageBox kind="error" title="Couldn't load jobs" detail={(jobs.error as Error)?.message} />
            )
            : (jobs.data?.length ?? 0) === 0 ? <EmptyState icon={Play} label="No jobs for this run" />
            : (
              <ul className="flex flex-col gap-2">
                {jobs.data!.map((job) => (
                  <li key={job.id} className="rounded-lg border border-line overflow-hidden">
                    <button onClick={() => job.htmlUrl && window.appOS.openExternal(job.htmlUrl)}
                      className={`hover-overlay w-full min-h-9 px-2.5 py-2 flex items-center gap-2 text-left ${job.htmlUrl ? 'cursor-pointer' : ''}`}>
                      <StatusIcon status={job.status} conclusion={job.conclusion} small />
                      <span className="text-[11px] font-medium text-fg truncate flex-1">{job.name}</span>
                      <StatusLabel status={job.status} conclusion={job.conclusion} />
                      {job.htmlUrl && <Icon icon={ExternalLink} size={14} className="text-fg-secondary" />}
                    </button>
                    {job.steps.length > 0 && (
                      <ul className="border-t border-line-subtle">
                        {job.steps.map((step) => (
                          <li key={step.number} className="h-7 pl-8 pr-2.5 flex items-center gap-2">
                            <StatusIcon status={step.status} conclusion={step.conclusion} small />
                            <span className="text-[11px] font-medium text-fg-secondary truncate flex-1">{step.name}</span>
                            <StatusLabel status={step.status} conclusion={step.conclusion} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
        </div>
      </div>
    </div>
  )
}

/** A status word in sentence case: "In progress", "Timed out". */
function StatusLabel({ status, conclusion }: { status: GhRunStatus; conclusion: GhRunConclusion }) {
  const raw = (status === 'completed' ? (conclusion ?? 'completed') : status).replace(/_/g, ' ')
  const label = raw.charAt(0).toUpperCase() + raw.slice(1)
  const color =
    status !== 'completed' ? 'text-fg-secondary'
      : conclusion === 'success' ? 'text-success-text'
      : conclusion === 'failure' || conclusion === 'timed_out' ? 'text-danger-text'
      : 'text-fg-secondary'
  return <span className={`text-[10px] font-medium shrink-0 ${color}`}>{label}</span>
}

function runLook(status: GhRunStatus, conclusion: GhRunConclusion): { icon: IconComponent; tone: TagTone; tip: string; spin?: boolean } {
  if (status !== 'completed') {
    if (status === 'queued' || status === 'waiting' || status === 'pending' || status === 'requested')
      return { icon: Clock, tone: 'grey', tip: 'Queued' }
    return { icon: LoaderCircle, tone: 'grey', tip: 'Running', spin: true }
  }
  switch (conclusion) {
    case 'success': return { icon: CircleCheck, tone: 'success', tip: 'Passed' }
    case 'failure': return { icon: CircleX, tone: 'danger', tip: 'Failed' }
    case 'timed_out': return { icon: CircleX, tone: 'danger', tip: 'Timed out' }
    case 'cancelled': return { icon: CircleMinus, tone: 'grey', tip: 'Cancelled' }
    case 'skipped': return { icon: CircleMinus, tone: 'grey', tip: 'Skipped' }
    case 'stale': return { icon: CircleMinus, tone: 'grey', tip: 'Stale' }
    case 'neutral': return { icon: CircleMinus, tone: 'grey', tip: 'Neutral' }
    default: return { icon: CircleDot, tone: 'grey', tip: 'Completed' }
  }
}

/** A run, job or step's state: the list-row pill in the runs list, a bare
 *  14px tag (`small`) in a run's details. */
function StatusIcon({ status, conclusion, small }: { status: GhRunStatus; conclusion: GhRunConclusion; small?: boolean }) {
  const look = runLook(status, conclusion)
  return <StatusTag icon={look.icon} tone={look.tone} tip={look.tip} spin={look.spin} bare={small} />
}
