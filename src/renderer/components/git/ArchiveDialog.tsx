import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { useArchive } from '@/hooks/useRepo'
import { gitApi } from '@/api/git'
import { ACCENT_BUTTON, BUTTON, TEXT_FIELD } from '@/components/nova/button-classes'
import { Segmented } from '@/components/nova/Segmented'
import { MessageBox } from '@/components/nova/Feedback'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

export function ArchiveDialog({ open, onOpenChange, repoPath }: Props) {
  const [ref, setRef] = useState('HEAD')
  const [format, setFormat] = useState<'zip' | 'tar.gz'>('zip')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const archive = useArchive(repoPath)

  async function handleExport() {
    setError(null); setDone(null)
    const ext = format === 'zip' ? 'zip' : 'tar.gz'
    const filters = [{ name: format.toUpperCase(), extensions: [ext] }]
    const out = await gitApi.saveFileDialog(`${ref.replace(/[^\w.-]/g, '_')}.${ext}`, filters)
    if (!out) return
    try {
      await archive.mutateAsync({ ref, format, outputPath: out })
      setDone(out)
    } catch (e: any) { setError(e?.message) }
  }

  function handleOpen(o: boolean) {
    if (!o) { setError(null); setDone(null) }
    onOpenChange(o)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Archive</DialogTitle>
          <DialogDescription>Export the tree at any ref as a zip or tar.gz.</DialogDescription>
        </DialogHeader>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-fg-secondary">Ref (branch, tag or commit)</span>
          <input value={ref} onChange={(e) => setRef(e.target.value)} className={`${TEXT_FIELD} font-mono`} />
        </label>
        <div className="flex flex-col gap-1.5 items-start">
          <span className="text-xs font-medium text-fg-secondary">Format</span>
          <Segmented
            value={format}
            onChange={setFormat}
            options={[{ key: 'zip', label: 'zip' }, { key: 'tar.gz', label: 'tar.gz' }]}
          />
        </div>
        {error && <MessageBox kind="error" title="Couldn't save archive" detail={error} />}
        {done && <MessageBox kind="success" title="Archive saved" detail={<span className="font-mono break-all">{done}</span>} />}
        <DialogFooter>
          <button onClick={() => handleOpen(false)} className={BUTTON}>Close</button>
          <button onClick={handleExport} disabled={!ref || archive.isPending} className={ACCENT_BUTTON}>
            {archive.isPending ? 'Archiving…' : 'Save…'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
