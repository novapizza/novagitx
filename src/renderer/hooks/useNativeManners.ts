import { useEffect } from 'react'

/**
 * Nova › Keyboard and focus, as in Lumia's App.tsx (2026-12-05):
 * - A mouse click never leaves focus on a button, link or menu item; Tab,
 *   Enter and Space keep it. Text fields keep the focus a click gives them.
 * - The window becoming active drops focus from a button it landed on.
 * - Esc takes focus off the focused control (not in text fields).
 * - A select opened with the mouse shows no focus ring and gives up focus
 *   once picked.
 * - html.mac for macOS-only styles.
 */
export function useNativeManners(): void {
  useEffect(() => {
    document.documentElement.classList.toggle('mac', window.appOS.platform === 'darwin')

    const MOUSE_BLUR = 'button, a, [role="button"], [role="menuitem"], [role="tab"]'
    const blurIfMatched = () => {
      const el = document.activeElement
      if (el instanceof HTMLElement && el.matches(MOUSE_BLUR)) el.blur()
    }
    const onClick = (e: MouseEvent) => { if (e.detail !== 0) blurIfMatched() }
    const onUp = () => blurIfMatched()
    const onWindowFocus = () => setTimeout(blurIfMatched, 0)

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      const el = document.activeElement
      if (!(el instanceof HTMLElement) || el === document.body) return
      if (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
      el.blur()
    }

    let mouseOpened: HTMLSelectElement | null = null
    const onDown = (e: PointerEvent) => {
      const sel = (e.target as Element | null)?.closest?.('select')
      mouseOpened = sel instanceof HTMLSelectElement ? sel : null
      if (mouseOpened) {
        const el = mouseOpened
        el.dataset.mouseFocus = ''
        el.addEventListener('blur', () => { delete el.dataset.mouseFocus }, { once: true })
      }
    }
    const onKeyDown = () => { mouseOpened = null }
    const onChange = (e: Event) => {
      if (e.target instanceof HTMLSelectElement && e.target === mouseOpened) {
        e.target.blur()
        mouseOpened = null
      }
    }

    document.addEventListener('click', onClick, true)
    document.addEventListener('pointerup', onUp, true)
    window.addEventListener('focus', onWindowFocus)
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('change', onChange, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('pointerup', onUp, true)
      window.removeEventListener('focus', onWindowFocus)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('change', onChange, true)
    }
  }, [])
}
