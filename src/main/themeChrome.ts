/** The window chrome's colours per theme: the main process's one copy of
 *  three Nova roles from src/renderer/index.css (Nova › Window chrome ›
 *  Shared copy of values). scripts/check-theme-chrome.mjs holds them equal
 *  to the CSS; run it after changing either. */
export type ThemeMode = 'light' | 'dark'

export type Chrome = { background: string; toolbar: string; symbol: string }

export const THEME_CHROME: Record<ThemeMode, Chrome> = {
  // background = --color-background, toolbar = --color-toolbar (the top bar,
  // under the Windows caption buttons), symbol = --color-fg-secondary
  dark: { background: '#131313', toolbar: '#151515', symbol: '#b4b4b4' },
  light: { background: '#f5f5f5', toolbar: '#f7f7f7', symbol: '#575757' },
}

/** The top bar's height above its 1px edge line: the Windows caption
 *  buttons fill it, as the traffic lights centre in it on macOS. */
export const TOP_BAR_CONTENT_H = 52

/** The same height at an interface size (Settings › Appearance): the
 *  Windows title bar overlay grows with the zoomed page. */
export function topBarContentHeight(zoom: number): number {
  return Math.round(TOP_BAR_CONTENT_H * zoom)
}

/** The user's custom theme (Settings › Appearance) moves these colours; the
 *  renderer works them out from the picks and sends them with the mode. */
const overrides: Partial<Record<ThemeMode, Chrome>> = {}

export function setChromeOverride(mode: ThemeMode, chrome: Chrome | null): void {
  if (chrome) overrides[mode] = chrome
  else delete overrides[mode]
}

/** Repaint a window's native chrome for a theme. */
export function applyThemeChrome(win: Electron.BrowserWindow, mode: ThemeMode): void {
  const c = overrides[mode] ?? THEME_CHROME[mode]
  win.setBackgroundColor(c.background)
  if (process.platform === 'win32') {
    const height = topBarContentHeight(win.webContents.getZoomFactor())
    win.setTitleBarOverlay?.({ color: c.toolbar, symbolColor: c.symbol, height })
  }
}
