import type { MouseEvent, ReactNode } from 'react'
import { Search, GitBranch, ArrowDownToLine, ArrowUpFromLine, RotateCw, Plus, Settings, Sun, LoaderCircle } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useThemeContext } from '@/ThemeContext'
import { Icon, type IconComponent } from '@/components/nova/Icon'
import { MoonSlim } from '@/components/nova/icons'
import { ICON_BUTTON, ICON_BUTTON_FRAME } from '@/components/nova/button-classes'
import { OnStrip } from '@/components/nova/OnStrip'
import { useKeyTip } from '@/hooks/useKeyTip'
import { useShowThemeButton } from '@/lib/themePicks'
import { useUpdateState } from '@/lib/updates'

// Today's app logo (public/logo.png): the Nova icon kit's isn't approved yet
// (Jasper, 2026-12-05; design/STYLEGUIDE.md › Differs).
const logo = `${import.meta.env.BASE_URL}logo.png`

interface TitleBarProps {
  /** Welcome (no repository open): only the logo and the theme button. */
  bare?: boolean
  currentBranch?: string | null
  onOpenPalette?: () => void
  onFetch?: () => void
  onPull?: () => void
  onPush?: () => void
  onOpenRepo?: () => void
  onCloneRepo?: () => void
  onBrowseGitHub?: () => void
  onInitRepo?: () => void
  onCreateBranch?: () => void
  onRenameBranch?: () => void
  onOpenSettings?: () => void
  /** Settings is showing: the gear shows the on state and closes it. */
  settingsOpen?: boolean
  /** GitHub controls (account switcher + panel toggles), composed by the page. */
  githubSlot?: ReactNode
  isFetching?: boolean
  isPulling?: boolean
  isPushing?: boolean
}

const isMac = window.appOS.platform === 'darwin'

/** The window's top bar (Nova › Window chrome): 53px (52px + its edge line),
 *  the drag region. macOS: traffic lights at (20, 19), the logo from x 96.
 *  Windows: mirrored, the native window controls at the right. Left: logo and
 *  name. Middle: the command palette's search field. Right: the page's
 *  controls (Pull / Push / Fetch, Branch and New, GitHub), then the app's own
 *  (theme, Settings). Groups gap-10 apart, buttons gap-3. */
export function TitleBar({
  bare,
  currentBranch = null,
  onOpenPalette,
  onFetch,
  onPull,
  onPush,
  onOpenRepo,
  onCloneRepo,
  onBrowseGitHub,
  onInitRepo,
  onCreateBranch,
  onRenameBranch,
  onOpenSettings,
  settingsOpen,
  githubSlot,
  isFetching,
  isPulling,
  isPushing,
}: TitleBarProps) {
  const handleDoubleClick = (e: MouseEvent<HTMLElement>) => {
    // Only on the bar's empty space, not its controls.
    if ((e.target as HTMLElement).closest('button, a, input, [role="button"]')) return
    window.appOS.toggleMaximize()
  }
  const searchTip = useKeyTip('Search', 'palette.toggle')
  const pullTip = useKeyTip('Pull', 'remote.pull')
  const pushTip = useKeyTip('Push', 'remote.push')
  const fetchTip = useKeyTip('Fetch', 'remote.fetch')
  const settingsTip = useKeyTip('Settings', 'repo.settings')
  // A downloaded update waits in Settings › About: the new-things dot.
  const updateReady = useUpdateState().phase === 'ready'

  return (
    <header
      onDoubleClick={handleDoubleClick}
      className={`relative z-10 edge-b shrink-0 flex items-center gap-10 app-drag bg-toolbar h-[53px] pb-px ${
        isMac ? 'pl-24 pr-5' : 'flex-row-reverse pl-5 pr-[160px]'
      }`}
    >
      <div className={`flex items-center gap-1.5 h-10 shrink-0 ${isMac ? '' : 'flex-row-reverse'}`}>
        <img src={logo} alt="" className="w-[30px] h-[30px] shrink-0" draggable={false} />
        <span className="text-[21px] leading-none font-extrabold text-fg">NovaGitX</span>
      </div>

      {settingsOpen || bare ? (
        <div className="flex-1" />
      ) : (
        <div className="flex-1 min-w-0 flex justify-center">
          <button
            onClick={onOpenPalette}
            data-tip={searchTip}
            aria-label="Search commits, branches and files"
            className="relative w-full max-w-[480px] h-8 pl-[30px] pr-2.5 flex items-center rounded-lg bg-elevated border border-line text-xs font-medium text-fg-tertiary hover:bg-elevated-hover"
          >
            <Icon icon={Search} size={16} className="absolute left-[7px] text-fg-tertiary" />
            <span className="truncate">Search commits, branches and files</span>
          </button>
        </div>
      )}

      <div className={`flex items-center gap-10 ${isMac ? '' : 'flex-row-reverse'}`}>
        {!settingsOpen && !bare && (
          <>
            <div className={`flex items-center gap-3 ${isMac ? '' : 'flex-row-reverse'}`}>
              <BarButton icon={ArrowDownToLine} tip={pullTip} label="Pull" busy={isPulling} onClick={onPull} />
              <BarButton icon={ArrowUpFromLine} tip={pushTip} label="Push" busy={isPushing} onClick={onPush} />
              <BarButton icon={RotateCw} tip={fetchTip} label="Fetch" busy={isFetching} onClick={onFetch} />
            </div>

            <div className={`flex items-center gap-3 ${isMac ? '' : 'flex-row-reverse'}`}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className={`${ICON_BUTTON} group/on relative`} data-tip="Branch" aria-label="Branch actions">
                    <Icon icon={GitBranch} size={16} />
                    <MenuOpenStrip />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={onCreateBranch}>Create branch…</DropdownMenuItem>
                  <DropdownMenuItem onClick={onRenameBranch} disabled={!currentBranch}>
                    Rename current branch…
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onOpenPalette}>Check out branch…</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className={`${ICON_BUTTON} group/on relative`} data-tip="New" aria-label="Open, clone or create a repository">
                    <Icon icon={Plus} size={16} />
                    <MenuOpenStrip />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={onOpenRepo}>Open repository…</DropdownMenuItem>
                  <DropdownMenuItem onClick={onCloneRepo}>Clone repository…</DropdownMenuItem>
                  <DropdownMenuItem onClick={onBrowseGitHub}>Clone from GitHub…</DropdownMenuItem>
                  <DropdownMenuItem onClick={onInitRepo}>New repository…</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {githubSlot}
          </>
        )}

        <div className={`flex items-center gap-3 ${isMac ? '' : 'flex-row-reverse'}`}>
          <ThemeToggle />
          {bare ? null : settingsOpen ? (
            <button
              onClick={onOpenSettings}
              className={`${ICON_BUTTON_FRAME} group/on relative text-fg hover:bg-elevated-hover`}
              data-tip="Close"
              aria-label="Close Settings"
              aria-pressed
            >
              <Icon icon={Settings} size={16} />
              {updateReady && <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent pointer-events-none" />}
              <OnStrip />
            </button>
          ) : (
            <button onClick={onOpenSettings} className={`${ICON_BUTTON} relative`} data-tip={settingsTip} aria-label={updateReady ? 'Settings, update ready' : 'Settings'}>
              <Icon icon={Settings} size={16} />
              {updateReady && <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent pointer-events-none" />}
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

/** The on strip while the button's menu is open (Nova › Callouts and menus ›
 *  Closing). Radix marks the trigger data-state="open". */
export function MenuOpenStrip() {
  return (
    <span className="hidden group-data-[state=open]/on:contents">
      <OnStrip />
    </span>
  )
}

/** The moon in dark mode, the sun in light. Light and dark are two equal
 *  choices, so it has no on state (Nova › Buttons and controls). */
function ThemeToggle() {
  const { mode, toggle } = useThemeContext()
  // Settings › Appearance can hide it; a Light | Dark row there takes over.
  const show = useShowThemeButton()
  if (!show) return null
  return (
    <button onClick={toggle} className={ICON_BUTTON} data-tip="Theme" aria-label={`Theme: ${mode === 'dark' ? 'Dark' : 'Light'}`}>
      <Icon icon={mode === 'dark' ? MoonSlim : Sun} size={16} />
    </button>
  )
}

/** A framed icon button whose action runs a while: the icon turns into the
 *  grey spinner and the button is disabled until it's done. */
function BarButton({ icon, tip, label, busy, onClick }: {
  icon: IconComponent
  tip: string
  label: string
  busy?: boolean
  onClick?: () => void
}) {
  return (
    // Busy, it can't run again, but the spinner stays grey (fg-secondary), not
    // the faint disabled grey.
    <button onClick={onClick} disabled={busy} className={busy ? `${ICON_BUTTON_FRAME} text-fg-secondary` : ICON_BUTTON} data-tip={tip} aria-label={busy ? `${label} running` : label}>
      <Icon icon={busy ? LoaderCircle : icon} size={16} className={busy ? 'animate-spin' : ''} />
    </button>
  )
}
