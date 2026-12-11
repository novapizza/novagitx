import * as electronMain from 'electron/main'
import { shell } from 'electron'
import { checkForUpdatesManually } from './updater.js'
import { INTERFACE_SIZES, getInterfaceSize, setInterfaceSize, stepInterfaceSize } from './interfaceSize.js'

const { app, Menu } = electronMain

const REPO_URL = 'https://github.com/novapizza/novagitx'

/**
 * Builds the application menu. On macOS the "Check for Updates…" item sits right
 * under "About NovaGitX" in the app menu, matching platform convention; on
 * Windows/Linux (which have no app menu) it lives under Help.
 *
 * Setting a custom menu replaces Electron's default, so the standard Edit/View/
 * Window roles are recreated here to preserve copy/paste, dev tools, etc.
 */
export function buildAppMenu(): void {
  const isMac = process.platform === 'darwin'
  // Zoom items grey out where they would change nothing (Nova › Settings ›
  // Interface size › Keys); index.ts rebuilds the menu on each change.
  const zoom = getInterfaceSize()
  const atSmallest = zoom === INTERFACE_SIZES[0]
  const atLargest = zoom === INTERFACE_SIZES[INTERFACE_SIZES.length - 1]

  const checkForUpdatesItem: Electron.MenuItemConstructorOptions = {
    label: 'Check for Updates…',
    click: () => checkForUpdatesManually(),
  }

  const template: Electron.MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              checkForUpdatesItem,
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          } as Electron.MenuItemConstructorOptions,
        ]
      : []),
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        // The interface size's steps (Settings › Appearance), in place of
        // Chromium's zoom roles; Cmd+= zooms in too, as with the role.
        { label: 'Reset Zoom', accelerator: 'CmdOrCtrl+0', enabled: !atSmallest, click: () => setInterfaceSize(1) },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+Plus', enabled: !atLargest, click: () => stepInterfaceSize(1) },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', enabled: !atLargest, click: () => stepInterfaceSize(1), visible: false, acceleratorWorksWhenHidden: true },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', enabled: !atSmallest, click: () => stepInterfaceSize(-1) },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      role: 'window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac
          ? ([
              { type: 'separator' },
              { role: 'front' },
              { type: 'separator' },
              { role: 'window' },
            ] as Electron.MenuItemConstructorOptions[])
          : ([{ role: 'close' }] as Electron.MenuItemConstructorOptions[])),
      ],
    },
    {
      role: 'help',
      submenu: [
        ...(!isMac
          ? ([checkForUpdatesItem, { type: 'separator' }] as Electron.MenuItemConstructorOptions[])
          : []),
        { label: 'Learn More', click: () => shell.openExternal(REPO_URL) },
      ],
    },
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
