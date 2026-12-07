import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { useMailmap, useMailmapMutation } from '@/hooks/useRepo'
import { ACCENT_BUTTON, BUTTON, TEXT_AREA } from '@/components/nova/button-classes'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
}

export function MailmapEditor({ open, onOpenChange, repoPath }: Props) {
  const { data: content = '' } = useMailmap(open ? repoPath : null)
  const write = useMailmapMutation(repoPath)
  const [text, setText] = useState('')
  useEffect(() => { if (open) setText(content) }, [open, content])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>.mailmap</DialogTitle>
          <DialogDescription>
            One entry per line: <code className="font-mono font-medium text-fg">Real Name &lt;real@email&gt; Old Name &lt;old@email&gt;</code>
          </DialogDescription>
        </DialogHeader>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label=".mailmap"
          className={`${TEXT_AREA} font-mono min-h-[280px] scrollbar-mac`}
        />
        <DialogFooter>
          <button onClick={() => onOpenChange(false)} className={BUTTON}>Cancel</button>
          <button onClick={async () => { await write.mutateAsync(text); onOpenChange(false) }} disabled={write.isPending}
            className={ACCENT_BUTTON}>
            {write.isPending ? 'Saving…' : 'Save'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
