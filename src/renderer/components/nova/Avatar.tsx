import { useState } from 'react'
import { initials } from '@/types/git'

/** A person or repository: their picture when there is one (a GitHub
 *  avatar is the user's content), else initials on a grey tile (elevated,
 *  line ring, fg-secondary), the same for everyone (design/STYLEGUIDE.md ›
 *  Extra colours). */
export function Avatar({ name, src, size = 20, square }: { name: string; src?: string | null; size?: 20 | 24 | 32 | 36; square?: boolean }) {
  const [failed, setFailed] = useState(false)
  const shape = square ? 'rounded-md' : 'rounded-full'
  const text = size <= 20 ? 'text-[8px]' : size <= 24 ? 'text-[9px]' : 'text-[11px]'
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        draggable={false}
        onError={() => setFailed(true)}
        className={`${shape} shrink-0 object-cover`}
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={`${shape} ${text} shrink-0 inline-flex items-center justify-center bg-elevated ring-1 ring-inset ring-line font-semibold text-fg-secondary`}
      style={{ width: size, height: size }}
    >
      {initials(name)}
    </span>
  )
}
