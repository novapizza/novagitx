import { useState, type ReactNode } from 'react'
import {
  ChevronRight, ChevronDown, GitBranch, Cloud, Tag, Archive, Folder, FilePen, Trash2, Plus,
  RotateCcw, FolderOpen, Pencil, Upload, ArrowDownToLine, Link, Scissors, X,
} from 'lucide-react'
import type { RefGroups, GitRef } from '@/types/git'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Icon, type IconComponent } from '@/components/nova/Icon'
import { Avatar } from '@/components/nova/Avatar'
import { BUTTON } from '@/components/nova/button-classes'
import { MenuOpenStrip } from '@/components/git/TitleBar'
import { useRepoStore } from '@/store/repoStore'
import { useUiStore } from '@/store/uiStore'
import { gitApi } from '@/api/git'

/* The sidebar (design/STYLEGUIDE.md › Sidebar): bg-toolbar, 28px rows like
   Nova's menu rows, folds with a 14px chevron, the checked-out branch in
   the accent. */

/** Row indent: the row's own 10px (px-2.5), then 16px per level, one icon
 *  and its gap. */
const indent = (depth: number) => 10 + depth * 16

// A node in the branch name tree. Leaves carry a `branch`; folders carry `children`.
// Git refs can't be both a path and a prefix (e.g. `feat` and `feat/x` can't coexist),
// so a node is always either a leaf or a folder, never both.
interface BranchNode {
  name: string // last path segment, shown as the label
  path: string // full prefix up to this node, used as React key
  branch?: GitRef
  children: BranchNode[]
}

function buildBranchTree(branches: GitRef[]): BranchNode[] {
  const root: BranchNode = { name: '', path: '', children: [] }
  for (const b of branches) {
    const parts = b.name.split('/')
    let node = root
    parts.forEach((part, i) => {
      const isLeaf = i === parts.length - 1
      const path = parts.slice(0, i + 1).join('/')
      let child = node.children.find((c) => c.name === part)
      if (!child) {
        child = { name: part, path, children: [] }
        node.children.push(child)
      }
      if (isLeaf) child.branch = b
      node = child
    })
  }
  return sortNodes(root.children)
}

// Folders first, then leaves; alphabetical within each. Recurses into folders.
function sortNodes(nodes: BranchNode[]): BranchNode[] {
  nodes.sort((a, b) => {
    const aFolder = a.children.length > 0
    const bFolder = b.children.length > 0
    if (aFolder !== bFolder) return aFolder ? -1 : 1
    return a.name.localeCompare(b.name)
  })
  for (const n of nodes) if (n.children.length) sortNodes(n.children)
  return nodes
}

interface BranchTreeProps {
  nodes: BranchNode[]
  depth: number
  currentBranch: string | null
  onCheckout: (branch: string) => void
  onCreateBranch: (from: string) => void
  onDeleteBranch: (name: string) => void
  onRenameBranch?: (name: string) => void
  onSetUpstream?: (branch: string) => void
}

function BranchTree(props: BranchTreeProps) {
  const { nodes, depth, currentBranch, onCheckout, onCreateBranch, onDeleteBranch, onRenameBranch, onSetUpstream } = props
  return (
    <>
      {nodes.map((node) =>
        node.children.length ? (
          <FolderRow key={node.path} label={node.name} depth={depth}>
            <BranchTree {...props} nodes={node.children} depth={depth + 1} />
          </FolderRow>
        ) : (
          node.branch && (
            <BranchItem
              key={node.path}
              branch={node.branch}
              label={node.name}
              depth={depth}
              active={node.branch.name === currentBranch}
              onCheckout={() => onCheckout(node.branch!.name)}
              onCreateFrom={() => onCreateBranch(node.branch!.name)}
              onDelete={() => onDeleteBranch(node.branch!.name)}
              onRename={onRenameBranch ? () => onRenameBranch(node.branch!.name) : undefined}
              onSetUpstream={onSetUpstream ? () => onSetUpstream(node.branch!.name) : undefined}
            />
          )
        )
      )}
    </>
  )
}

interface RemoteBranchTreeProps {
  nodes: BranchNode[]
  depth: number
  onSelectRef?: (objectId: string) => void
  onCheckoutRemote?: (remoteBranch: string) => void
}

// Same folder tree as BranchTree, but leaves are RemoteBranchItems.
function RemoteBranchTree(props: RemoteBranchTreeProps) {
  const { nodes, depth, onSelectRef, onCheckoutRemote } = props
  return (
    <>
      {nodes.map((node) =>
        node.children.length ? (
          <FolderRow key={node.path} label={node.name} depth={depth}>
            <RemoteBranchTree {...props} nodes={node.children} depth={depth + 1} />
          </FolderRow>
        ) : (
          node.branch && (
            <RemoteBranchItem
              key={node.path}
              branch={node.branch}
              label={node.name}
              depth={depth}
              onSelect={onSelectRef ? () => onSelectRef(node.branch!.objectId) : undefined}
              onCheckout={
                onCheckoutRemote
                  ? () => onCheckoutRemote(node.branch!.completeName.replace('refs/remotes/', ''))
                  : undefined
              }
            />
          )
        )
      )}
    </>
  )
}

/** A 28px sidebar row: 16px icon, label at the Control rank. */
const ROW = 'w-full h-7 flex items-center gap-2 pr-2.5 rounded-md text-xs font-medium text-left'
const ROW_REST = 'text-fg-secondary hover:bg-toolbar-hover hover:text-fg'
const ROW_CURRENT = 'bg-accent text-on-accent'

/** A folder of grouped branch names (or a remote): a fold row, chevron then
 *  folder icon. */
function FolderRow({ label, depth, children, onContext }: { label: string; depth: number; children: ReactNode; onContext?: ReactNode }) {
  const [open, setOpen] = useState(true)
  const row = (
    <button
      onClick={() => setOpen((o) => !o)}
      style={{ paddingLeft: indent(depth) - 2 }}
      className={`${ROW} ${ROW_REST} gap-0.5`}
      aria-expanded={open}
    >
      <Icon icon={open ? ChevronDown : ChevronRight} size={14} />
      <Icon icon={Folder} size={16} className="text-fg-tertiary mr-1.5" />
      <span className="truncate">{label}</span>
    </button>
  )
  return (
    <div>
      {onContext ? (
        <ContextMenu>
          <ContextMenuTrigger asChild>{row}</ContextMenuTrigger>
          {onContext}
        </ContextMenu>
      ) : row}
      {open && children}
    </div>
  )
}

interface SidebarProps {
  refs: RefGroups
  repoName: string
  currentBranch: string | null
  onCheckout: (branch: string) => void
  onCreateBranch: (from: string) => void
  onDeleteBranch: (name: string) => void
  onRenameBranch?: (name: string) => void
  onDeleteTag?: (name: string) => void
  onPushTag?: (name: string) => void
  onApplyStash: (ref: string) => void
  onDropStash: (ref: string) => void
  onShowStaging: () => void
  /** The staging area is showing (Working tree is the current row). */
  stagingShown?: boolean
  changeCount: number
  onCheckoutRemote?: (remoteBranch: string) => void
  onSelectRef?: (objectId: string) => void
  onSetUpstream?: (branch: string) => void
  onPruneRemote?: (remote: string) => void
  onPopStash?: (ref: string) => void
  width?: number
}

export function Sidebar({
  refs,
  repoName,
  currentBranch,
  onCheckout,
  onCreateBranch,
  onDeleteBranch,
  onRenameBranch,
  onDeleteTag,
  onPushTag,
  onApplyStash,
  onDropStash,
  onShowStaging,
  stagingShown,
  changeCount,
  onCheckoutRemote,
  onSelectRef,
  onSetUpstream,
  onPruneRemote,
  onPopStash,
  width = 260,
}: SidebarProps) {
  const { recentRepos, repoInfo, setRepo, removeRecent } = useRepoStore()
  const branchView = useUiStore((s) => s.branchView)
  const [switchLoading, setSwitchLoading] = useState(false)

  const remoteGroups = refs.remotes.reduce<Record<string, GitRef[]>>((acc, r) => {
    ;(acc[r.remote] ||= []).push(r)
    return acc
  }, {})

  async function openRepo() {
    setSwitchLoading(true)
    try {
      const info = await gitApi.openRepo()
      if (info) setRepo(info)
    } finally {
      setSwitchLoading(false)
    }
  }

  async function switchToPath(path: string) {
    setSwitchLoading(true)
    try {
      const info = await gitApi.getRepoInfo(path)
      setRepo(info)
    } finally {
      setSwitchLoading(false)
    }
  }

  // Other repos in the recent list (not current)
  const otherRepos = recentRepos.filter((r) => r.path !== recentRepos.find((x) => x.name === repoName)?.path)

  return (
    <aside style={{ width }} className="shrink-0 flex flex-col min-h-0 bg-toolbar border-r border-line">
      <div className="p-2.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={`${BUTTON} group/on relative w-full`}
              data-tip={repoInfo?.path ?? repoName}
              aria-label={`Repository: ${repoName}`}
            >
              <Avatar name={repoName} size={20} square />
              <span className="min-w-0 flex-1 truncate text-left text-fg">{repoName}</span>
              <Icon icon={ChevronDown} size={16} />
              <MenuOpenStrip />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[260px]">
            {otherRepos.map((r) => (
              <DropdownMenuItem
                key={r.path}
                onClick={() => switchToPath(r.path)}
                disabled={switchLoading}
                className="group/recent"
              >
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    e.preventDefault()
                    removeRecent(r.path)
                  }}
                  data-tip="Remove"
                  aria-label={`Remove ${r.name} from recent`}
                  className="w-5 h-5 -mr-1 inline-flex items-center justify-center rounded-md text-fg-tertiary hover:text-fg invisible group-hover/recent:visible group-data-[highlighted]/recent:visible"
                >
                  <Icon icon={X} size={14} />
                </button>
              </DropdownMenuItem>
            ))}
            {otherRepos.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem icon={FolderOpen} onClick={openRepo} disabled={switchLoading}>
              Open another repository…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-2.5 pb-2.5 flex flex-col gap-3 [&>*]:shrink-0">
        <button
          onClick={onShowStaging}
          style={{ paddingLeft: indent(0) }}
          className={`${ROW} ${stagingShown ? ROW_CURRENT : ROW_REST}`}
        >
          <Icon icon={FilePen} size={16} />
          <span className="truncate">Working tree</span>
          {changeCount > 0 && (
            <span className={`ml-auto text-[10px] font-medium tabular-nums ${stagingShown ? '' : 'text-fg-secondary'}`}>
              {changeCount}
            </span>
          )}
        </button>

        <Fold label="Branches">
          {branchView === 'grouped' ? (
            <BranchTree
              nodes={buildBranchTree(refs.branches)}
              depth={0}
              currentBranch={currentBranch}
              onCheckout={onCheckout}
              onCreateBranch={onCreateBranch}
              onDeleteBranch={onDeleteBranch}
              onRenameBranch={onRenameBranch}
              onSetUpstream={onSetUpstream}
            />
          ) : (
            refs.branches.map((b) => (
              <BranchItem
                key={b.completeName}
                branch={b}
                depth={0}
                active={b.name === currentBranch}
                onCheckout={() => onCheckout(b.name)}
                onCreateFrom={() => onCreateBranch(b.name)}
                onDelete={() => onDeleteBranch(b.name)}
                onRename={onRenameBranch ? () => onRenameBranch(b.name) : undefined}
                onSetUpstream={onSetUpstream ? () => onSetUpstream(b.name) : undefined}
              />
            ))
          )}
        </Fold>

        <Fold label="Remotes">
          {Object.entries(remoteGroups).map(([remote, branches]) => (
            <FolderRow
              key={remote}
              label={remote}
              depth={0}
              onContext={onPruneRemote && (
                <ContextMenuContent>
                  <ContextMenuItem icon={Scissors} onClick={() => onPruneRemote(remote)}>Prune remote</ContextMenuItem>
                </ContextMenuContent>
              )}
            >
              {branchView === 'grouped' ? (
                <RemoteBranchTree
                  nodes={buildBranchTree(branches)}
                  depth={1}
                  onSelectRef={onSelectRef}
                  onCheckoutRemote={onCheckoutRemote}
                />
              ) : (
                branches.map((b) => (
                  <RemoteBranchItem
                    key={b.completeName}
                    branch={b}
                    depth={1}
                    onSelect={onSelectRef ? () => onSelectRef(b.objectId) : undefined}
                    onCheckout={onCheckoutRemote ? () => onCheckoutRemote(b.completeName.replace('refs/remotes/', '')) : undefined}
                  />
                ))
              )}
            </FolderRow>
          ))}
        </Fold>

        {refs.tags.length > 0 && (
          <Fold label="Tags">
            {refs.tags.map((t) => (
              <TagItem
                key={t.completeName}
                tag={t}
                onSelect={onSelectRef ? () => onSelectRef(t.commitId) : undefined}
                onDelete={onDeleteTag ? () => onDeleteTag(t.name) : undefined}
                onPush={onPushTag ? () => onPushTag(t.name) : undefined}
              />
            ))}
          </Fold>
        )}

        {refs.stashes.length > 0 && (
          <Fold label="Stashes">
            {refs.stashes.map((s) => (
              <StashItem
                key={s.completeName}
                stash={s}
                onApply={() => onApplyStash(s.completeName)}
                onDrop={() => onDropStash(s.completeName)}
                onPop={onPopStash ? () => onPopStash(s.completeName) : undefined}
              />
            ))}
          </Fold>
        )}
      </div>
    </aside>
  )
}

/** A fold (Nova › Settings › Folds): the caption is a button at the Control
 *  rank with a 14px chevron, right closed, down open. */
function Fold({ label, children, defaultOpen = true }: { label: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="h-7 px-1 flex items-center gap-1 text-xs font-medium text-fg-secondary hover:text-fg"
      >
        <Icon icon={open ? ChevronDown : ChevronRight} size={14} />
        {label}
      </button>
      {open && <div className="mt-0.5">{children}</div>}
    </div>
  )
}

function SidebarRow({ icon, label, depth, current, onClick, trailing }: {
  icon: IconComponent
  label: string
  depth: number
  current?: boolean
  onClick?: () => void
  trailing?: ReactNode
}) {
  return (
    <button
      onClick={onClick}
      style={{ paddingLeft: indent(depth) }}
      className={`${ROW} ${current ? ROW_CURRENT : ROW_REST}`}
      aria-current={current || undefined}
    >
      <Icon icon={icon} size={16} />
      <span className="truncate">{label}</span>
      {trailing}
    </button>
  )
}

function BranchItem({
  branch,
  active,
  label,
  depth,
  onCheckout,
  onCreateFrom,
  onDelete,
  onRename,
  onSetUpstream,
}: {
  branch: GitRef
  active: boolean
  label?: string // shown instead of branch.name (grouped view shows the leaf segment)
  depth: number
  onCheckout: () => void
  onCreateFrom: () => void
  onDelete: () => void
  onRename?: () => void
  onSetUpstream?: () => void
}) {
  const ahead = branch.ahead ?? 0
  const behind = branch.behind ?? 0
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div>
          <SidebarRow
            icon={GitBranch}
            label={label ?? branch.name}
            depth={depth}
            current={active}
            onClick={onCheckout}
            trailing={(ahead > 0 || behind > 0) && (
              <span className={`ml-auto shrink-0 flex items-center gap-1 text-[10px] font-medium tabular-nums ${active ? '' : 'text-fg-secondary'}`}>
                {ahead > 0 && <span aria-label={`${ahead} ahead`}>↑{ahead}</span>}
                {behind > 0 && <span aria-label={`${behind} behind`}>↓{behind}</span>}
              </span>
            )}
          />
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextMenuItem icon={GitBranch} onClick={onCheckout} disabled={active}>Check out</ContextMenuItem>
        <ContextMenuItem icon={Plus} onClick={onCreateFrom}>New branch from here…</ContextMenuItem>
        {onRename && <ContextMenuItem icon={Pencil} onClick={onRename}>Rename branch…</ContextMenuItem>}
        {onSetUpstream && <ContextMenuItem icon={Link} onClick={onSetUpstream}>Set upstream…</ContextMenuItem>}
        <ContextMenuSeparator />
        <ContextMenuItem icon={Trash2} danger onClick={onDelete} disabled={active}>Delete branch</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

function TagItem({
  tag,
  onSelect,
  onDelete,
  onPush,
}: {
  tag: GitRef
  onSelect?: () => void
  onDelete?: () => void
  onPush?: () => void
}) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div>
          <SidebarRow icon={Tag} label={tag.name} depth={0} onClick={onSelect} />
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        {onPush && <ContextMenuItem icon={Upload} onClick={onPush}>Push tag</ContextMenuItem>}
        {onPush && onDelete && <ContextMenuSeparator />}
        {onDelete && <ContextMenuItem icon={Trash2} danger onClick={onDelete}>Delete tag</ContextMenuItem>}
      </ContextMenuContent>
    </ContextMenu>
  )
}

function RemoteBranchItem({
  branch,
  label,
  depth,
  onSelect,
  onCheckout,
}: {
  branch: GitRef
  label?: string // shown instead of branch.name (grouped view shows the leaf segment)
  depth: number
  onSelect?: () => void
  onCheckout?: () => void
}) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div>
          <SidebarRow icon={Cloud} label={label ?? branch.name} depth={depth} onClick={onSelect} />
        </div>
      </ContextMenuTrigger>
      {onCheckout && (
        <ContextMenuContent className="w-52">
          <ContextMenuItem icon={ArrowDownToLine} onClick={onCheckout}>Check out tracking branch</ContextMenuItem>
        </ContextMenuContent>
      )}
    </ContextMenu>
  )
}

function StashItem({
  stash,
  onApply,
  onDrop,
  onPop,
}: {
  stash: GitRef
  onApply: () => void
  onDrop: () => void
  onPop?: () => void
}) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div>
          <SidebarRow icon={Archive} label={stash.name} depth={0} />
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-44">
        {onPop && <ContextMenuItem icon={ArrowDownToLine} onClick={onPop}>Pop stash</ContextMenuItem>}
        <ContextMenuItem icon={RotateCcw} onClick={onApply}>Apply stash</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem icon={Trash2} danger onClick={onDrop}>Drop stash</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
