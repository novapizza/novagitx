import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { usePatchMutations } from '@/hooks/useRepo'
import { gitApi } from '@/api/git'
import { MessageBox } from '@/components/nova/Feedback'
import { Group, Row, Select, Toggle } from '@/components/nova/SettingsRows'
import { BUTTON, ACCENT_BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
  branches: string[]
  currentBranch: string | null
  mode: 'format' | 'apply'
}

const LABEL = 'text-xs font-medium text-fg-secondary'

export function PatchDialog({ open, onOpenChange, repoPath, branches, currentBranch, mode }: Props) {
  const [base, setBase] = useState('')
  const [outputDir, setOutputDir] = useState('')
  const [patchPath, setPatchPath] = useState('')
  const [useAm, setUseAm] = useState(true)
  const [result, setResult] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { formatPatch, applyPatch } = usePatchMutations(repoPath)

  const available = branches.filter((b) => b !== currentBranch)

  async function pickDir() {
    const dir = await gitApi.openDirDialog()
    if (dir) setOutputDir(dir)
  }

  async function pickFile() {
    const file = await gitApi.openFileDialog([{ name: 'Patch files', extensions: ['patch', 'diff', 'eml'] }])
    if (file) setPatchPath(file)
  }

  async function handleFormat() {
    if (!base || !outputDir) return
    setError(null)
    setResult(null)
    try {
      const files = await formatPatch.mutateAsync({ base, outputDir })
      setResult(files)
    } catch (e: any) { setError(e?.message) }
  }

  async function handleApply() {
    if (!patchPath) return
    setError(null)
    try {
      await applyPatch.mutateAsync({ patchPath, useAm })
      onOpenChange(false)
    } catch (e: any) { setError(e?.message) }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(480px,calc(100vw-32px))]">
        <DialogHeader>
          <DialogTitle>{mode === 'format' ? 'Format patch' : 'Apply patch'}</DialogTitle>
        </DialogHeader>

        {mode === 'format' ? (
          <>
            <div className="flex flex-col gap-2">
              <span className={LABEL}>Since branch</span>
              <Select
                value={base}
                onChange={setBase}
                options={available.map((b) => ({ value: b, label: b }))}
                label="Since branch"
                placeholder="Pick a branch"
                className="font-mono"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="patch-output" className={LABEL}>Output folder</label>
              <div className="flex gap-3">
                <input
                  id="patch-output"
                  value={outputDir}
                  onChange={(e) => setOutputDir(e.target.value)}
                  placeholder="/path/to/patches"
                  className={`${TEXT_FIELD} flex-1 min-w-0 font-mono`}
                />
                <button type="button" onClick={pickDir} className={BUTTON}>
                  Browse…
                </button>
              </div>
            </div>
            {result && (
              <MessageBox
                kind="success"
                title={`${result.length} patch ${result.length !== 1 ? 'files' : 'file'} created`}
                detail={result.length > 0 && (
                  <span className="block font-mono">
                    {result.map((f, i) => <span key={i} className="block truncate">{f}</span>)}
                  </span>
                )}
              />
            )}
            {error && <MessageBox kind="error" title="Couldn't export patches" detail={error} />}
            <DialogFooter>
              <button type="button" onClick={() => onOpenChange(false)} className={BUTTON}>
                {result ? 'Close' : 'Cancel'}
              </button>
              {!result && (
                <button
                  onClick={handleFormat}
                  disabled={!base || !outputDir || formatPatch.isPending}
                  className={ACCENT_BUTTON}
                >
                  {formatPatch.isPending ? 'Exporting…' : 'Export patches'}
                </button>
              )}
            </DialogFooter>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <label htmlFor="patch-file" className={LABEL}>Patch file</label>
              <div className="flex gap-3">
                <input
                  id="patch-file"
                  value={patchPath}
                  onChange={(e) => setPatchPath(e.target.value)}
                  placeholder="/path/to/file.patch"
                  className={`${TEXT_FIELD} flex-1 min-w-0 font-mono`}
                />
                <button type="button" onClick={pickFile} className={BUTTON}>
                  Browse…
                </button>
              </div>
            </div>
            <Group>
              <Row
                label={<>Use <span className="font-mono">git am</span></>}
                description="Keeps each commit's author and date"
              >
                <Toggle checked={useAm} onChange={setUseAm} label="Use git am" />
              </Row>
            </Group>
            {error && <MessageBox kind="error" title="Couldn't apply patch" detail={error} />}
            <DialogFooter>
              <button type="button" onClick={() => onOpenChange(false)} className={BUTTON}>
                Cancel
              </button>
              <button
                onClick={handleApply}
                disabled={!patchPath || applyPatch.isPending}
                className={ACCENT_BUTTON}
              >
                {applyPatch.isPending ? 'Applying…' : 'Apply patch'}
              </button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
