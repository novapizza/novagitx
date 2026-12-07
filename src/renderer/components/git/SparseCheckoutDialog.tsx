import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { useSparseCheckout, useSparseCheckoutMutation } from '@/hooks/useRepo'
import { ACCENT_BUTTON, BUTTON, TEXT_AREA } from '@/components/nova/button-classes'
import { Toggle } from '@/components/nova/SettingsRows'
import { MessageBox } from '@/components/nova/Feedback'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

export function SparseCheckoutDialog({ open, onOpenChange, repoPath }: Props) {
  const { data } = useSparseCheckout(open ? repoPath : null)
  const set = useSparseCheckoutMutation(repoPath)
  const [text, setText] = useState('')
  const [cone, setCone] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open && data) {
      setText(data.patterns.join('\n'))
      setCone(data.cone)
    }
  }, [open, data])

  async function handleSave() {
    setError(null)
    const patterns = text.split('\n').map((l) => l.trim()).filter(Boolean)
    try {
      await set.mutateAsync({ patterns, cone })
      onOpenChange(false)
    } catch (e: any) { setError(e?.message) }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Sparse checkout</DialogTitle>
          <DialogDescription>
            Check out only part of the working tree. One pattern per line; an empty list turns sparse checkout off.
          </DialogDescription>
        </DialogHeader>
        <label className="flex items-center justify-between gap-3 text-xs font-medium text-fg-secondary">
          Cone mode (faster, each pattern is a folder path)
          <Toggle checked={cone} onChange={setCone} label="Cone mode" />
        </label>
        <div className="flex flex-col gap-1.5">
          <textarea value={text} onChange={(e) => setText(e.target.value)}
            placeholder={cone ? 'src/\ndocs/' : '/src/**\n!**/*.test.ts'}
            aria-label="Patterns"
            className={`${TEXT_AREA} font-mono min-h-[200px] scrollbar-mac`} />
          {data && (
            <p className="text-[10px] font-medium text-fg-secondary tabular-nums">
              Currently {data.enabled ? 'on' : 'off'}, {data.patterns.length} pattern{data.patterns.length === 1 ? '' : 's'}
            </p>
          )}
        </div>
        {error && <MessageBox kind="error" title="Couldn't apply sparse checkout" detail={error} />}
        <DialogFooter>
          <button onClick={() => onOpenChange(false)} className={BUTTON}>Cancel</button>
          <button onClick={handleSave} disabled={set.isPending} className={ACCENT_BUTTON}>
            {set.isPending ? 'Applying…' : 'Apply'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
