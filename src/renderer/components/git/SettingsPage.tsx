import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Plus, Copy, KeyRound, SlidersHorizontal, Palette, Github, FileCog, FileText, Keyboard, RotateCcw, Info, RefreshCw } from 'lucide-react'
import { useGitConfig, useGitConfigMutations } from '@/hooks/useRepo'
import { gitApi } from '@/api/git'
import type { GitConfigEntry } from '@/types/git'
import { HotkeysPanel } from '@/components/git/HotkeysPanel'
import { GitHubAccountsPanel } from '@/components/github/GitHubAccountsPanel'
import { useUiStore } from '@/store/uiStore'
import { Group, Row, Select, Toggle } from '@/components/nova/SettingsRows'
import { ColorSwatches } from '@/components/nova/ColorSwatches'
import { useThemeContext } from '@/ThemeContext'
import { ACCENT_PRESETS, LIGHT_BASE_PRESETS, DARK_BASE_PRESETS, DEFAULTS, clampAccent, clampBase } from '@/lib/theme-colors'
import { previewPick, setPick, setShowThemeButton, useShowThemeButton, useThemePicks } from '@/lib/themePicks'
import { Segmented } from '@/components/nova/Segmented'
import { Icon, type IconComponent } from '@/components/nova/Icon'
import { MessageBox, Wait, EmptyState } from '@/components/nova/Feedback'
import { ACCENT_BUTTON, BUTTON, ICON_BUTTON, ICON_BUTTON_FRAME, TEXT_AREA, TEXT_FIELD } from '@/components/nova/button-classes'
import { toast } from '@/lib/toast'
import { checkNow, useUpdateState } from '@/lib/updates'

export type SettingsTab = 'general' | 'appearance' | 'github' | 'config' | 'template' | 'ssh' | 'keys' | 'about'

const NAV: { id: SettingsTab; icon: IconComponent; label: string }[] = [
  { id: 'general', icon: SlidersHorizontal, label: 'General' },
  { id: 'appearance', icon: Palette, label: 'Appearance' },
  { id: 'github', icon: Github, label: 'GitHub' },
  { id: 'config', icon: FileCog, label: 'Git config' },
  { id: 'template', icon: FileText, label: 'Commit template' },
  { id: 'ssh', icon: KeyRound, label: 'SSH keys' },
  { id: 'keys', icon: Keyboard, label: 'Keyboard' },
  { id: 'about', icon: Info, label: 'About' },
]

/** Settings, built like Lumia's (src/windows/settings/Settings.tsx): a page
 *  in place of the sidebar and main column. The section list at the left
 *  jumps to a section (instant, no smooth scroll) and follows the scroll;
 *  every section sits on one page in a centred column. The top bar's gear
 *  shows the on state and closes it. */
export function SettingsPage({ repoPath, initialTab }: { repoPath: string | null; initialTab?: SettingsTab }) {
  const [active, setActive] = useState<SettingsTab>(initialTab ?? 'general')
  const updateReady = useUpdateState().phase === 'ready'
  const scrollRef = useRef<HTMLDivElement>(null)
  // While a jump scrolls the page, the scroll spy keeps the picked section.
  const jumpLock = useRef(false)

  const jumpTo = (id: SettingsTab) => {
    setActive(id)
    jumpLock.current = true
    document.getElementById(`settings-${id}`)?.scrollIntoView({ block: 'start' })
  }

  // Callers (Manage accounts in the account menu) can open at a section.
  useEffect(() => {
    if (initialTab) requestAnimationFrame(() => jumpTo(initialTab))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab])

  // Scroll spy: the last section whose heading reached the top of the area,
  // or the last one once the area is scrolled to the bottom.
  const onScroll = () => {
    if (jumpLock.current) return
    const area = scrollRef.current
    if (!area) return
    const top = area.getBoundingClientRect().top
    let current: SettingsTab = NAV[0].id
    if (area.scrollTop + area.clientHeight >= area.scrollHeight - 2) {
      current = NAV[NAV.length - 1].id
    } else {
      for (const { id } of NAV) {
        const el = document.getElementById(`settings-${id}`)
        if (el && el.getBoundingClientRect().top - top <= 48) current = id
      }
    }
    setActive(current)
  }
  const releaseJumpLock = () => { jumpLock.current = false }

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <nav className="w-48 shrink-0 bg-toolbar border-r border-line px-3 pt-3 flex flex-col gap-1" aria-label="Settings sections">
        {NAV.map(({ id, icon, label }) => (
          <button
            key={id}
            onClick={() => jumpTo(id)}
            aria-current={active === id ? 'true' : undefined}
            className={`h-8 px-2.5 flex items-center gap-2 rounded-lg text-xs font-medium text-left ${
              active === id ? 'bg-accent text-on-accent' : 'text-fg-secondary hover:text-fg'
            }`}
          >
            <Icon icon={icon} size={16} />
            {label}
            {id === 'about' && updateReady && (
              <span className={`ml-auto w-1.5 h-1.5 rounded-full ${active === id ? 'bg-on-accent' : 'bg-accent'}`} aria-label="New" />
            )}
          </button>
        ))}
      </nav>

      <div
        ref={scrollRef}
        className="flex-1 min-w-0 overflow-y-auto bg-content"
        onScroll={onScroll}
        onWheel={releaseJumpLock}
        onKeyDown={releaseJumpLock}
        onPointerDown={releaseJumpLock}
      >
        <div className="max-w-xl mx-auto px-5 pt-5 pb-8 space-y-6">
          <Section id="general" title="General"><GeneralSection /></Section>
          <Section id="appearance" title="Appearance"><AppearanceSection /></Section>
          <Section id="github" title="GitHub"><GitHubAccountsPanel /></Section>
          <Section id="config" title="Git config"><ConfigSection repoPath={repoPath} /></Section>
          <Section id="template" title="Commit template"><TemplateSection /></Section>
          <Section id="ssh" title="SSH keys"><SshSection /></Section>
          <Section id="keys" title="Keyboard"><HotkeysPanel /></Section>
          <Section id="about" title="About"><AboutSection /></Section>
        </div>
      </div>
    </div>
  )
}

/** A section: its heading (the nav's jump target) over its content. */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={`settings-${id}`} className="scroll-mt-5">
      <h2 className="mb-2 px-1 text-sm font-semibold text-fg">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

// ── General ─────────────────────────────────────────────────────────────────

function GeneralSection() {
  const branchView = useUiStore((s) => s.branchView)
  const setBranchView = useUiStore((s) => s.setBranchView)
  return (
    <Group>
      <Row label="Show branches" description="How the sidebar lists branches. In folders, feat/login and feat/signup share a feat folder.">
        <Segmented
          value={branchView}
          onChange={setBranchView}
          equal
          options={[
            { key: 'grouped', label: 'In folders' },
            { key: 'flat', label: 'Flat' },
          ]}
        />
      </Row>
    </Group>
  )
}

// ── Appearance ──────────────────────────────────────────────────────────────

// As in Lumia's Settings › Appearance: the same five hues in every row.
const named = (values: string[], names: string[]) => values.map((value, i) => ({ value, name: names[i] }))
const PRESET_NAMES = ['Blue', 'Cyan', 'Green', 'Orange', 'Pink']
const ACCENT_SWATCHES = named(ACCENT_PRESETS, PRESET_NAMES)
const LIGHT_BASE_SWATCHES = named(LIGHT_BASE_PRESETS, PRESET_NAMES)
const DARK_BASE_SWATCHES = named(DARK_BASE_PRESETS, PRESET_NAMES)
const clampLight = (hex: string) => clampBase(hex, 'light')
const clampDark = (hex: string) => clampBase(hex, 'dark')

/** Custom themes (Nova › Custom themes), built like Lumia's Appearance: the
 *  top bar's moon / sun (or, hidden, a Light | Dark row), the accent, and
 *  the base of the mode on screen. Each row offers Default, five presets
 *  and Custom; a changed row gets a reset button. */
function AppearanceSection() {
  const picks = useThemePicks()
  const showButton = useShowThemeButton()
  const { mode, setMode } = useThemeContext()
  const interfaceSize = useInterfaceSize()
  return (
    <Group>
      <Row label="Show theme button" description="Switches light and dark in the top bar.">
        <Toggle checked={showButton} onChange={setShowThemeButton} label="Show theme button" />
      </Row>
      {!showButton && (
        <Row label="Choose theme">
          <Segmented<'light' | 'dark'>
            value={mode}
            onChange={(m) => { if (m !== mode) setMode(m) }}
            options={[{ key: 'light', label: 'Light' }, { key: 'dark', label: 'Dark' }]}
          />
        </Row>
      )}
      <Row label="Choose accent" description="Selected items, on states and dots.">
        <div className="flex items-center gap-3">
          {picks.accent !== null && <ResetButton label="accent" onClick={() => setPick('accent', null)} />}
          <ColorSwatches value={picks.accent} defaultColor={DEFAULTS.dark.accent} presets={ACCENT_SWATCHES} onChange={(v) => setPick('accent', v)} clamp={clampAccent} label="accent" kind="accent" onPreview={(hex) => previewPick('accent', hex)} />
        </div>
      </Row>
      {/* Only the base of the mode on screen; the other mode's row shows
          after the moon / sun flips it. */}
      {mode === 'light' && (
        <Row label="Choose light base" description="Tints the window in light mode.">
          <div className="flex items-center gap-3">
            {picks.lightBase !== null && <ResetButton label="light base" onClick={() => setPick('lightBase', null)} />}
            <ColorSwatches value={picks.lightBase} defaultColor={DEFAULTS.light.background} presets={LIGHT_BASE_SWATCHES} onChange={(v) => setPick('lightBase', v)} clamp={clampLight} label="light base" kind="light" onPreview={(hex) => previewPick('lightBase', hex)} />
          </div>
        </Row>
      )}
      {mode === 'dark' && (
        <Row label="Choose dark base" description="Tints the window in dark mode.">
          <div className="flex items-center gap-3">
            {picks.darkBase !== null && <ResetButton label="dark base" onClick={() => setPick('darkBase', null)} />}
            <ColorSwatches value={picks.darkBase} defaultColor={DEFAULTS.dark.background} presets={DARK_BASE_SWATCHES} onChange={(v) => setPick('darkBase', v)} clamp={clampDark} label="dark base" kind="dark" onPreview={(hex) => previewPick('darkBase', hex)} />
          </div>
        </Row>
      )}
      <Row label="Choose interface size" description="Makes text, icons and controls larger.">
        <div className="flex items-center gap-3">
          {interfaceSize !== '1' && <ResetButton label="interface size" onClick={() => void window.theme.setInterfaceSize(1)} />}
          <Segmented<InterfaceSizeKey>
            value={interfaceSize}
            onChange={(k) => { if (k !== interfaceSize) void window.theme.setInterfaceSize(Number(k)) }}
            options={INTERFACE_SIZES.map((k) => ({ key: k, label: `${Math.round(Number(k) * 100)}%` }))}
          />
        </div>
      </Row>
    </Group>
  )
}

/** Nova › Settings › Interface size: the window's zoom, kept by the main
 *  process, which also moves it from the View menu and Cmd+Plus / Minus / 0. */
const INTERFACE_SIZES = ['1', '1.1', '1.25', '1.5'] as const
type InterfaceSizeKey = (typeof INTERFACE_SIZES)[number]

function useInterfaceSize(): InterfaceSizeKey {
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    let live = true
    void window.theme.getInterfaceSize().then((z) => { if (live) setZoom(z) })
    const off = window.theme.onInterfaceSizeChanged(setZoom)
    return () => { live = false; off() }
  }, [])
  return INTERFACE_SIZES.find((k) => Number(k) === zoom) ?? '1'
}

/** Back to the default: a framed icon button left of the row's control. */
function ResetButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} data-tip="Reset" aria-label={`Reset ${label} to default`} className={ICON_BUTTON}>
      <Icon icon={RotateCcw} size={16} />
    </button>
  )
}

// ── About ───────────────────────────────────────────────────────────────────

/** As in Lumia's About (Nova › Updates and release notes): the version, and
 *  what the updater found. NovaGitX's updater still downloads a new version
 *  on its own (design/STYLEGUIDE.md › Differs), so the row shows it
 *  downloading, then Restart with the new-things dot installs it. Check
 *  checks at once; dev builds never check, so they get no Check. */
function AboutSection() {
  const update = useUpdateState()
  const canCheck = !import.meta.env.DEV && update.phase !== 'downloading' && update.phase !== 'ready'
  const description =
    update.phase === 'downloading' ? `Version ${update.version} is downloading`
    : update.phase === 'ready' ? `Version ${update.version} is ready`
    : update.phase === 'latest' ? 'Latest version'
    : undefined
  return (
    <Group>
      <Row label={`Version ${__APP_VERSION__}`} description={description}>
        <div className="flex items-center gap-3">
          {canCheck && (
            <button
              onClick={checkNow}
              disabled={update.phase === 'checking'}
              className={update.phase === 'checking' ? `${ICON_BUTTON_FRAME} text-fg-secondary` : ICON_BUTTON}
              data-tip="Check"
              aria-label="Check for updates"
            >
              <Icon icon={RefreshCw} size={16} className={update.phase === 'checking' ? 'animate-spin' : ''} />
            </button>
          )}
          {update.phase === 'downloading' && <button disabled className={BUTTON}>Updating…</button>}
          {update.phase === 'ready' && (
            <button onClick={() => window.appOS.installUpdate()} className={`${BUTTON} relative`}>
              Restart
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent pointer-events-none" />
            </button>
          )}
        </div>
      </Row>
    </Group>
  )
}

// ── Git config ──────────────────────────────────────────────────────────────

const COMMON_KEYS = [
  { key: 'user.name',          label: 'User name' },
  { key: 'user.email',         label: 'User email' },
  { key: 'user.signingkey',    label: 'GPG signing key' },
  { key: 'commit.gpgsign',     label: 'Sign commits by default', hint: 'true or false' },
  { key: 'commit.template',    label: 'Commit message template', hint: 'a file path' },
  { key: 'core.editor',        label: 'Editor' },
  { key: 'core.autocrlf',      label: 'Convert line endings', hint: 'true, false or input' },
  { key: 'pull.rebase',        label: 'Rebase when pulling', hint: 'true, false or merges' },
  { key: 'diff.tool',          label: 'External diff tool' },
  { key: 'merge.tool',         label: 'External merge tool' },
  { key: 'init.defaultBranch', label: 'Default branch name' },
] as const

function ConfigSection({ repoPath }: { repoPath: string | null }) {
  const [scope, setScope] = useState<'local' | 'global'>('local')
  const { data: entries = [] } = useGitConfig(repoPath, scope)
  const { set, unset } = useGitConfigMutations(repoPath)
  const [draft, setDraft] = useState<Record<string, string>>({})

  const map = useMemo<Record<string, GitConfigEntry>>(() => {
    const m: Record<string, GitConfigEntry> = {}
    for (const e of entries) m[e.key] = e
    return m
  }, [entries])

  useEffect(() => { setDraft({}) }, [scope])

  async function commit(key: string, raw: string) {
    const value = raw.trim()
    if (!value) {
      if (map[key]) await unset.mutateAsync({ key, scope })
    } else if (map[key]?.value !== value) {
      await set.mutateAsync({ key, value, scope })
    }
  }

  async function saveAll() {
    for (const { key } of COMMON_KEYS) {
      if (key in draft) await commit(key, draft[key])
    }
    setDraft({})
  }

  return (
    <>
      <Group>
        <Row
          label="Edit config for"
          description={scope === 'local' ? 'This repository (.git/config)' : 'Every repository on this Mac (~/.gitconfig)'}
        >
          <Segmented
            value={scope}
            onChange={setScope}
            equal
            options={[
              { key: 'local', label: 'Repository' },
              { key: 'global', label: 'Global' },
            ]}
          />
        </Row>
      </Group>

      <Group>
        {COMMON_KEYS.map((k) => {
          const current = map[k.key]?.value ?? ''
          const value = k.key in draft ? draft[k.key] : current
          return (
            <Row
              key={k.key}
              label={k.label}
              description={<span><span className="font-mono">{k.key}</span>{'hint' in k ? `, ${k.hint}` : ''}</span>}
            >
              <input
                value={value}
                onChange={(e) => setDraft({ ...draft, [k.key]: e.target.value })}
                aria-label={k.label}
                className={`${TEXT_FIELD} w-[260px] font-mono`}
              />
            </Row>
          )
        })}
      </Group>

      <div className="flex items-center justify-between gap-6">
        <p className="px-1 text-[10px] font-medium text-fg-secondary">External diff and merge tools must already be set up in git (code, meld).</p>
        <button onClick={saveAll} disabled={Object.keys(draft).length === 0 || set.isPending} className={ACCENT_BUTTON}>
          {set.isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </>
  )
}

// ── Commit template ─────────────────────────────────────────────────────────

function TemplateSection() {
  const [path, setPath] = useState('~/.gitmessage')
  const [content, setContent] = useState('')
  const [resolvedPath, setResolvedPath] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancel = false
    setLoading(true)
    gitApi.readCommitTemplate(path).then((r) => {
      if (cancel) return
      setContent(r.content)
      setResolvedPath(r.path)
      setLoading(false)
    }).catch(() => setLoading(false))
    return () => { cancel = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function reload() {
    setLoading(true)
    const r = await gitApi.readCommitTemplate(path)
    setContent(r.content); setResolvedPath(r.path); setLoading(false)
  }

  async function save() {
    setSaving(true)
    try {
      const file = await gitApi.writeCommitTemplate(path, content)
      setResolvedPath(file)
      toast('Template saved')
    } catch (e) {
      toast("Couldn't save template", { kind: 'error', detail: e })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Group>
        <Row
          label="Template file"
          description={<>Saved at <span className="font-mono">{resolvedPath || 'nowhere yet'}</span>. Set commit.template in Git config to use it.</>}
        >
          <div className="flex items-center gap-3">
            <input
              value={path}
              onChange={(e) => setPath(e.target.value)}
              onBlur={reload}
              placeholder="~/.gitmessage"
              aria-label="Template file"
              className={`${TEXT_FIELD} w-[220px] font-mono`}
            />
            <button onClick={reload} className={BUTTON}>Reload</button>
          </div>
        </Row>
      </Group>
      {loading ? (
        <Wait label="Loading template…" />
      ) : (
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={12}
          aria-label="Template"
          placeholder={'Subject line\n\nBody, wrapped at 72 characters\n\n# Lines starting with # are left out'}
          className={`${TEXT_AREA} w-full font-mono resize-y`}
        />
      )}
      <div className="flex justify-end">
        <button onClick={save} disabled={saving || loading} className={ACCENT_BUTTON}>
          {saving ? 'Saving…' : 'Save template'}
        </button>
      </div>
    </>
  )
}

// ── SSH keys ────────────────────────────────────────────────────────────────

function SshSection() {
  const [keys, setKeys] = useState<{ name: string; path: string; publicKey: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('id_ed25519_novagitx')
  const [type, setType] = useState<'ed25519' | 'rsa'>('ed25519')
  const [comment, setComment] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')

  async function refresh() {
    setLoading(true)
    try { setKeys(await gitApi.listSshKeys()) }
    finally { setLoading(false) }
  }

  useEffect(() => { refresh() }, [])

  async function generate() {
    setError('')
    setGenerating(true)
    try {
      await gitApi.generateSshKey({ name, type, comment, passphrase })
      setShowForm(false)
      setPassphrase('')
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGenerating(false)
    }
  }

  async function copy(key: string) {
    await navigator.clipboard.writeText(key)
    toast('Public key copied')
  }

  return (
    <>
      <div className="flex items-center justify-between gap-6">
        <p className="px-1 text-xs text-fg-secondary">Public keys in <span className="font-mono font-medium text-fg">~/.ssh/</span></p>
        {!showForm && (
          <button onClick={() => setShowForm(true)} className={BUTTON}>
            <Icon icon={Plus} size={16} />
            New key
          </button>
        )}
      </div>

      {showForm && (
        <Group title="New key">
          <Row label="File name">
            <input value={name} onChange={(e) => setName(e.target.value)} aria-label="File name" className={`${TEXT_FIELD} w-[240px] font-mono`} />
          </Row>
          <Row label="Type">
            <Select
              value={type}
              onChange={setType}
              label="Key type"
              options={[
                { value: 'ed25519', label: 'ed25519 (recommended)' },
                { value: 'rsa', label: 'rsa-4096' },
              ]}
            />
          </Row>
          <Row label="Comment" description="Often your email address">
            <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="you@example.com" aria-label="Comment" className={`${TEXT_FIELD} w-[240px]`} />
          </Row>
          <Row label="Passphrase" description="Optional">
            <input type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} aria-label="Passphrase" className={`${TEXT_FIELD} w-[240px]`} />
          </Row>
          <div className="px-3 py-2.5 flex flex-col gap-3">
            {error && <MessageBox kind="error" title="Couldn't create key" detail={error} />}
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className={BUTTON}>Cancel</button>
              <button onClick={generate} disabled={generating || !name.trim()} className={ACCENT_BUTTON}>
                {generating ? 'Creating key…' : 'Create key'}
              </button>
            </div>
          </div>
        </Group>
      )}

      {loading ? (
        <Wait label="Loading keys…" />
      ) : keys.length === 0 ? (
        <EmptyState icon={KeyRound} label="No keys in ~/.ssh/" />
      ) : (
        <Group>
          {keys.map((k) => (
            <Row
              key={k.path}
              label={<span className="font-mono">{k.name}</span>}
              description={<span className="font-mono break-all select-text">{k.publicKey}</span>}
            >
              <button onClick={() => copy(k.publicKey)} className={BUTTON} aria-label={`Copy public key ${k.name}`}>
                <Icon icon={Copy} size={16} />
                Copy
              </button>
            </Row>
          ))}
        </Group>
      )}
    </>
  )
}
