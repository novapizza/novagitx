import { useEffect, useState } from 'react'
import { syncChrome } from '@/lib/themePicks'

export type ThemeMode = 'light' | 'dark'

const STORAGE_KEY = 'novagitx-theme'

/** html.light switches the colour roles (index.css); html.dark stays for any
 *  `dark:` utility. index.html applies the saved mode before the first paint. */
function applyTheme(mode: ThemeMode) {
  const root = document.documentElement
  root.classList.toggle('light', mode === 'light')
  root.classList.toggle('dark', mode === 'dark')
}

/** Two states, light and dark (Nova › Colour). There is no System mode: the
 *  first launch takes the system's appearance and saves it, and from then on
 *  the moon / sun keeps the user's pick. A saved 'system' from an older build
 *  resolves the same way once. */
export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(() =>
    document.documentElement.classList.contains('light') ? 'light' : 'dark')

  useEffect(() => {
    // Save the first-launch pick, and tell main so native menus, scroll bars
    // and the window background follow the app's theme.
    localStorage.setItem(STORAGE_KEY, mode)
    syncChrome(mode)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function setMode(next: ThemeMode) {
    localStorage.setItem(STORAGE_KEY, next)
    setModeState(next)
    applyTheme(next)
    syncChrome(next)
  }

  const toggle = () => setMode(mode === 'dark' ? 'light' : 'dark')

  return { mode, isDark: mode === 'dark', setMode, toggle }
}
