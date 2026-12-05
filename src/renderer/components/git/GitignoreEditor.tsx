import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useGitignore, useGitattributes, useGitignoreMutations, useGitattributesMutations } from '@/hooks/useRepo'
import { ACCENT_BUTTON, BUTTON, TEXT_AREA } from '@/components/nova/button-classes'
import { MessageBox } from '@/components/nova/Feedback'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  repoPath: string | null
  file: 'gitignore' | 'gitattributes'
}

export function GitignoreEditor({ open, onOpenChange, repoPath, file }: Props) {
  const [content, setContent] = useState('')
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { data: gitignoreContent } = useGitignore(file === 'gitignore' ? repoPath : null)
  const { data: gitattributesContent } = useGitattributes(file === 'gitattributes' ? repoPath : null)
  const gitignoreMutations = useGitignoreMutations(repoPath)
  const gitattributesMutation = useGitattributesMutations(repoPath)

  const sourceContent = file === 'gitignore' ? gitignoreContent : gitattributesContent

  useEffect(() => {
    if (sourceContent !== undefined) setContent(sourceContent)
  }, [sourceContent])

  useEffect(() => {
    if (open) { setSaved(false); setError(null) }
  }, [open])

  const title = file === 'gitignore' ? '.gitignore' : '.gitattributes'

  async function handleSave() {
    setError(null)
    try {
      if (file === 'gitignore') {
        await gitignoreMutations.write.mutateAsync(content)
      } else {
        await gitattributesMutation.mutateAsync(content)
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (e: any) { setError(e?.message) }
  }

  const isPending = file === 'gitignore'
    ? gitignoreMutations.write.isPending
    : gitattributesMutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] h-[480px]">
        <DialogHeader>
          <DialogTitle>Edit {title}</DialogTitle>
        </DialogHeader>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          spellCheck={false}
          aria-label={title}
          className={`${TEXT_AREA} flex-1 min-h-0 w-full font-mono scrollbar-mac`}
          placeholder={file === 'gitignore' ? '# Patterns to ignore\nnode_modules/\n*.log' : '# Git attributes\n*.pb binary'}
        />

        {error && <MessageBox kind="error" title={`Couldn't save ${title}`} detail={error} />}

        <DialogFooter>
          <button type="button" onClick={() => onOpenChange(false)} className={BUTTON}>
            Close
          </button>
          <button onClick={handleSave} disabled={isPending} className={ACCENT_BUTTON}>
            {isPending ? 'Saving…' : saved ? 'Saved' : 'Save'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
