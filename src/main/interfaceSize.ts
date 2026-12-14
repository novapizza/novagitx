/** Settings › Appearance › Choose interface size (Nova › Settings ›
 *  Interface size): the whole window zooms by one of four steps. Main keeps
 *  the value in userData, applies it to every window and tells each window
 *  when it changes, so the menu, the keys and the Settings row agree. */
import * as electronMain from 'electron/main'
import { join } from 'path'
import { readFileSync, writeFileSync } from 'fs'
import { CHANNELS } from './ipc/channels.js'
import { topBarContentHeight } from './themeChrome.js'

const { app, BrowserWindow, screen } = electronMain

export const INTERFACE_SIZES = [1, 1.1, 1.25, 1.5] as const

/** The window's minimum size at 100%. */
export const MIN_WINDOW = { width: 800, height: 600 }

const file = () => join(app.getPath('userData'), 'interface-size.json')

let current: number | null = null
const listeners = new Set<(zoom: number) => void>()

/** Called after each change, once every window has the new size. */
export function onInterfaceSizeChanged(cb: (zoom: number) => void): void {
  listeners.add(cb)
}

export function getInterfaceSize(): number {
  if (current === null) {
    try {
      const saved = (JSON.parse(readFileSync(file(), 'utf8')) as { zoom?: unknown }).zoom
      current = INTERFACE_SIZES.find((s) => s === saved) ?? 1
    } catch {
      current = 1
    }
  }
  return current
}

/** Traffic lights at (20, 19) at 100%: 14px tall, centred in the top bar's
 *  52px above its 1px edge line. */
export function trafficLightPosition(z: number): { x: number; y: number } {
  return { x: Math.round(20 * z), y: Math.round((52 * z - 14) / 2) }
}

/** Zoom one window and fit its native parts to the new size. */
export function applyInterfaceSize(win: Electron.BrowserWindow, z = getInterfaceSize()): void {
  win.webContents.setZoomFactor(z)
  void win.webContents.setVisualZoomLevelLimits(1, 1)
  if (process.platform === 'darwin') win.setWindowButtonPosition(trafficLightPosition(z))
  if (process.platform === 'win32') win.setTitleBarOverlay?.({ height: topBarContentHeight(z) })

  // The minimum grows with z, up to the display's work area; a window
  // smaller than it grows to it, any other window keeps its size.
  const area = screen.getDisplayMatching(win.getBounds()).workAreaSize
  const minW = Math.min(Math.round(MIN_WINDOW.width * z), area.width)
  const minH = Math.min(Math.round(MIN_WINDOW.height * z), area.height)
  win.setMinimumSize(minW, minH)
  const [w, h] = win.getSize()
  if (w < minW || h < minH) win.setSize(Math.max(w, minW), Math.max(h, minH))
}

/** Set the size, save it and apply it to every window. */
export function setInterfaceSize(z: number): void {
  const next = INTERFACE_SIZES.find((s) => s === z)
  if (next === undefined || next === getInterfaceSize()) return
  current = next
  try {
    writeFileSync(file(), JSON.stringify({ zoom: next }))
  } catch {
    // Not saved: the size still holds until the app quits.
  }
  for (const win of BrowserWindow.getAllWindows()) {
    applyInterfaceSize(win, next)
    win.webContents.send(CHANNELS.INTERFACE_SIZE_CHANGED, next)
  }
  for (const cb of listeners) cb(next)
}

/** One step up or down, stopping at the ends. */
export function stepInterfaceSize(dir: 1 | -1): void {
  const i = INTERFACE_SIZES.indexOf(getInterfaceSize() as (typeof INTERFACE_SIZES)[number])
  const next = INTERFACE_SIZES[Math.min(INTERFACE_SIZES.length - 1, Math.max(0, i + dir))]
  setInterfaceSize(next)
}
