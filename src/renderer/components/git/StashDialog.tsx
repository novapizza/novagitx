import { useState } from 'react'
import { Archive, Play, Trash2, FileDiff } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useStashList, useStashDiff, useStashExtras, useStashMutations } from '@/hooks/useRepo'
import type { DiffFile } from '@/types/git'
import { Icon } from '@/components/nova/Icon'
import { MessageBox, Wait, EmptyState } from '@/components/nova/Feedback'
import { Segmented } from '@/components/nova/Segmented'
import { Group, Row, Toggle } from '@/components/nova/SettingsRows'
import { BUTTON, ACCENT_BUTTON, DANGER_BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import { FileStatusTag } from './FileStatusTag'
import { DIFF_BODY, lineBg, lineFg } from './diffLook'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

/** A failure: "Couldn't …" with git's message as the detail. */
type Failure = { title: string; detail?: string }

export function StashDialog({ open, onOpenChange, repoPath }: Props) {
  const [selectedRef, setSelectedRef] = useState<string | null>(null)
  const [saveMsg, setSaveMsg] = useState('')
  const [includeUntracked, setIncludeUntracked] = useState(false)
  const [saveAll, setSaveAll] = useState(false)
  const [tab, setTab] = useState<'list' | 'save'>('list')
  const [error, setError] = useState<Failure | null>(null)

  const { data: stashes = [], isLoading } = useStashList(repoPath)
  const { data: diff = [] } = useStashDiff(repoPath, selectedRef)
  const stashMutations = useStashMutations(repoPath)
  const stashExtras = useStashExtras(repoPath)

  async function handlePop(ref: string) {
    setError(null)
    try { await stashExtras.pop.mutateAsync(ref) } catch (e: any) { setError({ title: 'Couldn\'t pop stash', detail: e?.message }) }
  }

  async function handleApply(ref: string) {
    setError(null)
    try { await stashMutations.apply.mutateAsync(ref) } catch (e: any) { setError({ title: 'Couldn\'t apply stash', detail: e?.message }) }
  }

  async function handleDrop(ref: string) {
    setError(null)
    try {
      await stashMutations.drop.mutateAsync(ref)
      if (selectedRef === ref) setSelectedRef(null)
    } catch (e: any) { setError({ title: 'Couldn\'t drop stash', detail: e?.message }) }
  }

  async function handleSave() {
    setError(null)
    try {
      await stashExtras.saveFlags.mutateAsync({ message: saveMsg || undefined, includeUntracked, all: saveAll })
      setSaveMsg('')
      setTab('list')
    } catch (e: any) { setError({ title: 'Couldn\'t save stash', detail: e?.message }) }
  }

  const errorBox = error && <MessageBox kind="error" title={error.title} detail={error.detail} />

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(680px,calc(100vw-32px))] h-[520px]">
        <DialogHeader>
          <DialogTitle>Manage stashes</DialogTitle>
        </DialogHeader>
        <div className="self-start">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { key: 'list', label: `Stashes (${stashes.length})` },
              { key: 'save', label: 'New stash' },
            ]}
          />
        </div>

        {tab === 'save' && (
          <div className="flex-1 min-h-0 flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <label htmlFor="stash-message" className="text-xs font-medium text-fg-secondary">Message (optional)</label>
              <input
                id="stash-message"
                value={saveMsg}
                onChange={(e) => setSaveMsg(e.target.value)}
                placeholder="WIP description"
                className={TEXT_FIELD}
              />
            </div>
            <Group>
              <Row label="Include untracked files" description={<span className="font-mono">-u</span>}>
                <Toggle checked={includeUntracked} onChange={setIncludeUntracked} label="Include untracked files" />
              </Row>
              <Row label="Include ignored files" description={<span className="font-mono">-a</span>}>
                <Toggle checked={saveAll} onChange={setSaveAll} label="Include ignored files" />
              </Row>
            </Group>
            {errorBox}
          </div>
        )}

        {tab === 'list' && (
          <div className="flex-1 min-h-0 flex gap-3">
            <div className="w-[220px] shrink-0 rounded-lg bg-toolbar border border-line overflow-y-auto">
              {isLoading && <Wait label="Loading stashes…" />}
              {!isLoading && stashes.length === 0 && <EmptyState icon={Archive} label="No stashes" />}
              <div className="divide-y divide-line-subtle">
                {stashes.map((s) => (
                  <button
                    key={s.ref}
                    onClick={() => setSelectedRef(s.ref)}
                    className={`hover-overlay w-full min-h-[40px] px-3 py-2 text-left ${selectedRef === s.ref ? 'selection-ring' : ''}`}
                    aria-current={selectedRef === s.ref || undefined}
                  >
                    <p className="font-mono text-[11px] font-medium text-fg truncate">{s.ref}</p>
                    <p className="mt-0.5 text-[10px] font-medium text-fg-secondary truncate">{s.message}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-3">
              {selectedRef ? (
                <div className="flex-1 min-h-0 flex flex-col rounded-lg border border-line bg-content overflow-hidden">
                  <div className="shrink-0 h-[52px] px-2.5 bg-toolbar border-b border-line flex items-center gap-3">
                    <span className="font-mono text-[11px] font-medium text-fg flex-1 min-w-0 truncate">{selectedRef}</span>
                    <button
                      onClick={() => handleDrop(selectedRef)}
                      disabled={stashMutations.drop.isPending}
                      className={DANGER_BUTTON}
                    >
                      <Icon icon={Trash2} size={16} />
                      Drop
                    </button>
                    <button
                      onClick={() => handleApply(selectedRef)}
                      disabled={stashMutations.apply.isPending}
                      className={BUTTON}
                    >
                      <Icon icon={Play} size={16} />
                      Apply
                    </button>
                    <button
                      onClick={() => handlePop(selectedRef)}
                      disabled={stashExtras.pop.isPending}
                      className={ACCENT_BUTTON}
                    >
                      Pop
                    </button>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto p-2.5 flex flex-col gap-2.5">
                    {diff.length === 0 && <EmptyState icon={FileDiff} label="No diff available" />}
                    {diff.map((f: DiffFile, fi: number) => (
                      <div key={fi} className="shrink-0 rounded-lg border border-line overflow-hidden">
                        <div className="h-7 px-2.5 flex items-center gap-2 bg-toolbar border-b border-line-subtle">
                          <FileStatusTag status={f.status} />
                          <span className="min-w-0 truncate font-mono text-[11px] font-medium text-fg">{f.path}</span>
                        </div>
                        <div className={`overflow-auto max-h-[160px] ${DIFF_BODY}`}>
                          {f.lines.slice(0, 60).map((l, li) => (
                            <div key={li} className={`px-3 whitespace-pre ${lineBg(l.type)} ${lineFg(l.type)}`}>
                              {l.text}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState icon={Archive} label="Select a stash to preview" className="flex-1" />
              )}
              {errorBox}
            </div>
          </div>
        )}

        <DialogFooter>
          <button onClick={() => onOpenChange(false)} className={BUTTON}>
            Done
          </button>
          {tab === 'save' && (
            <button onClick={handleSave} disabled={stashExtras.saveFlags.isPending} className={ACCENT_BUTTON}>
              {stashExtras.saveFlags.isPending ? 'Saving…' : 'Save stash'}
            </button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
