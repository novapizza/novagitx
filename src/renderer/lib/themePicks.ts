import { useSyncExternalStore } from 'react'
import { DEFAULTS, deriveRoles, themeCss, validPick, type ThemeMode, type ThemePicks } from './theme-colors'

/* The user's custom theme (Nova › Custom themes; Settings › Appearance):
   an accent and a base per mode, each null for the default. Saved in
   localStorage together with the CSS they make, which index.html's inline
   script puts in place before the first paint, so nobody sees the default
   purple first. Roles come from lib/theme-colors.ts (Lumia's). */

const PICKS_KEY = 'novagitx-theme-picks'
const CSS_KEY = 'novagitx-theme-css'
const STYLE_ID = 'novagitx-theme'
const SHOW_BUTTON_KEY = 'novagitx-show-theme-button'

const EMPTY: ThemePicks = { accent: null, lightBase: null, darkBase: null }

function load(): ThemePicks {
  try {
    const raw = JSON.parse(localStorage.getItem(PICKS_KEY) ?? 'null') as Partial<ThemePicks> | null
    return { accent: validPick(raw?.accent), lightBase: validPick(raw?.lightBase), darkBase: validPick(raw?.darkBase) }
  } catch {
    return EMPTY
  }
}

let picks: ThemePicks = load()
let showThemeButton = localStorage.getItem(SHOW_BUTTON_KEY) !== 'false'
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/** Put a theme's CSS in the page (no flash: the same element index.html
 *  made before the first paint). */
function writeCss(css: string) {
  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null
  if (!el) {
    el = document.createElement('style')
    el.id = STYLE_ID
    document.head.appendChild(el)
  }
  el.textContent = css
}

function currentMode(): ThemeMode {
  return document.documentElement.classList.contains('light') ? 'light' : 'dark'
}

/** The window's native colours for a mode under the picks, for the main
 *  process (window background, the Windows title bar). */
export function chromeFor(mode: ThemeMode, p: ThemePicks = picks) {
  const r = { ...DEFAULTS[mode], ...deriveRoles(p, mode, { neutrals: true }) }
  return { background: r.background, toolbar: r.toolbar, symbol: r['fg-secondary'] }
}

/** Tell main the mode and its window colours. */
export function syncChrome(mode: ThemeMode = currentMode()) {
  const custom = mode === 'light' ? picks.lightBase : picks.darkBase
  void window.theme.setThemeSource(mode, custom || picks.accent ? chromeFor(mode) : undefined)
}

function apply(p: ThemePicks, save: boolean) {
  const css = themeCss(p, { neutrals: true })
  writeCss(css)
  if (save) {
    picks = p
    localStorage.setItem(PICKS_KEY, JSON.stringify(p))
    localStorage.setItem(CSS_KEY, css)
    syncChrome()
    emit()
  }
}

export function setPick(key: keyof ThemePicks, value: string | null) {
  apply({ ...picks, [key]: value ? value.toLowerCase() : null }, true)
}

/** The Custom picker being dragged: restyle live, don't save. */
export function previewPick(key: keyof ThemePicks, value: string) {
  apply({ ...picks, [key]: value.toLowerCase() }, false)
}

export function useThemePicks(): ThemePicks {
  return useSyncExternalStore(subscribe, () => picks)
}

/** Settings › Appearance › Show theme button (Nova › Custom themes: a
 *  setting can hide the top bar's moon / sun). */
export function setShowThemeButton(v: boolean) {
  showThemeButton = v
  localStorage.setItem(SHOW_BUTTON_KEY, String(v))
  emit()
}

export function useShowThemeButton(): boolean {
  return useSyncExternalStore(subscribe, () => showThemeButton)
}
