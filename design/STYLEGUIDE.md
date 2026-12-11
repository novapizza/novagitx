# NovaGitX Style Guide

NovaGitX follows the Nova Style Guide (`~/Documents/SaaS/Nova/STYLEGUIDE.md`). This file holds only what that guide leaves to the app: NovaGitX's screens, its words, its extra colours, its sign-off, and where it differs from Nova and why. Started 2026-12-05.

Where Nova has no rule for a screen (sidebar, commit graph, diff), the section copies the closest one and names it.

Jasper approved the decisions marked with his name on 2026-12-05.

## Screens

One main window. With no repository open it shows **Welcome**. With one open, the **Repository** screen:

- **Top bar** across the whole window.
- **Sidebar** at the left: the repository switcher, Working tree, then Branches, Remotes, Tags and Stashes.
- **Main column:** the branch bar, the commit graph, a resize handle, then the details panel (a commit's files and diff) or the staging area (the working tree), then the status bar.
- **Side panels** at the right, one at a time: Reflog, Pull requests, Issues, Actions.
- **Bottom bar** under everything, with the sign-off.

Over these: Settings, the command palette, about 30 dialogs (Merge, Rebase, Interactive rebase, Stash, Compare, Clone, Remotes, the GitHub dialogs and the rest), the merge editor, context menus, toasts and tooltips.

### Levels

| Level | Fill | Surfaces |
|---|---|---|
| Lowest | `content` | The commit graph, diffs, the staging area's file lists, the Settings page |
| Bars | `toolbar` | Top bar, sidebar, branch bar, the graph's column header, the details panel's tab bar, side panels, status bar |
| Top | `elevated` | Controls on the bars, menus, callouts, dialogs, toasts, the bottom bar |

The graph's header stays on `toolbar` while the rows scroll under it (Nova › Layers: nothing that scrolls looks higher than what it scrolls under).

### Top bar

Nova's top bar, 53px, the traffic lights at (20, 19).

- **Left:** `logo.svg` at 30px and "NovaGitX" at the Logo rank, from x 96 on macOS. The repository's name and path leave the top bar: the sidebar's switcher shows the name, its tooltip the path (Jasper, 2026-12-05).
- **Middle:** the command palette's search field: Nova's text field box, its 16px search icon 7px in, placeholder "Search", the ⌘K key cap at its right.
- **Right, the page's slot:** Pull, Push and Fetch (one group, `ICON_BUTTON`), then Branch and New (menus), then the GitHub group (account, Pull requests, Issues, Actions). Groups `gap-10` apart, buttons `gap-3`. A panel toggle that's open shows the on strip. A running Pull, Push or Fetch swaps its icon for the 16px spinner and disables the button.
- **Right, the app's own:** theme (moon / sun) and Settings.
- **Windows:** mirrored as Nova says.

### Sidebar

Copies NovaFinder's sidebar, which copies Nova's Settings nav column.

- `bg-toolbar`, a `line` edge at its right, resizable as today.
- **Repository switcher** at the top: a framed button (`BUTTON`, full width) with the repository's initials tile, its name and a chevron. It opens a menu: recent repositories, then "Open another repository…".
- **Working tree** row, with the change count at its right (Meta rank, `tabular-nums`) while there are changes. Today's orange dot goes.
- **Folds:** Branches, Remotes, Tags, Stashes, and each remote inside Remotes. A caption is a button at the Control rank with a 14px chevron, right closed, down open. No uppercase or letter spacing.
- **Rows:** 28px (`h-7 px-2.5 rounded-md`, Nova › Dense lists and tables), a 16px icon in `fg-secondary`, the name at the Control rank, `toolbar-hover` under the pointer. The checked-out branch is `bg-accent text-on-accent`.
- **Ahead / behind:** "↑2 ↓1" at the Meta rank, `tabular-nums`, `fg-secondary` (`on-accent` on the current branch).
- **Folder rows** (grouped branch names): a 16px folder icon in `fg-tertiary`. Today's yellow goes.
- The footer line goes. The counts move to the status bar.

### Branch bar

The bar under the top bar, 52px plus its edge, `bg-toolbar`, `p-2.5`. It also takes the log filter's row, so there's one bar instead of two (Jasper, 2026-12-05).

- **Left:** the current branch at the Group rank with a 16px branch icon. "Detached HEAD" in `warning-text` when detached. Then the changes button (`BUTTON`, "3 changes"), with the on strip while the staging area shows.
- **Middle:** the message filter (Nova's search field), the author field, then "All branches | This branch" as a segmented control. Advanced opens a second row under the bar with the pickaxe and path fields.
- **Right:** Undo (`BUTTON`, disabled when it can't run), Reflog (on strip while open), More (a menu: Merge, Rebase, Remotes, Interactive rebase, and the rest of today's More).

### Commit graph

Nova's list rows are cards with gaps. A log needs a table, so the graph copies NovaFinder's list view.

- **Header:** Meta rank, `fg-secondary`, `bg-toolbar`, a `line` edge under it. Columns: Message, Author, Date, Hash. Column resize handles show the col-resize pointer and no colour.
- **Rows:** 40px (Nova › Dense lists and tables), no edge, a `line-subtle` divider. `hover-overlay` under the pointer; the selected row gets the inset `--selection-ring`.
- **Message:** List rank, `fg`. Author: List rank, `fg-secondary`. Date and hash: List rank, `fg-tertiary`, `tabular-nums`, the hash in the system mono.
- **Dates** read "5m", "3h", "2d", "4w" as today; the tooltip has `YYYY-MM-DD HH:MM`.
- **Lanes and ref pills:** see Extra colours.
- **Loading:** "Loading commits…" with the grey spinner, centred. "Loading more…" the same, in the row after the last.

### Details panel and staging area

- **Tab bar:** `bg-toolbar`, `edge-b`, the tabs as a segmented control.
- **File list:** List rank rows, 28px, a status tag per file (Badges and tags, the list-row pill). Paths in the system mono.
- **Diff:** the system mono at 11px, 16px lines, on `content`. Line numbers `fg-tertiary`. Added and removed lines use the diff roles (Extra colours).
- **Commit details:** the subject at the Section rank, the body at the Body rank, the fields (Author, Date, Hash, Parents) as label / value rows at the Meta and List ranks.
- **Commit box** (staging area): Nova's text field, multi-line; Commit is the accent button.

### Behaviour that moved in the restyle

Jasper, 2026-12-05. Each control still does what it did.

- Merge…, Rebase… and Remotes… moved from the branch bar into its More menu (with the palette and their keys as before).
- The log filter's clear-all × became a × inside the message and pickaxe fields.
- Settings is a page instead of a dialog; the More menu's Settings… went, since the gear and ⌘, open it.
- Row actions (stage, unstage, check out from the reflog) show while their row is under the pointer; deletes in rows are bare and turn red under the pointer.
- Clean's "Remove N items" rests grey and turns red under the pointer (Nova › Delete buttons).
- The GitHub panels show an error box when a load fails (before: an empty list or an endless wait), and their sign-in state opens the sign-in dialog.

### Side panels

Reflog, Pull requests, Issues and Actions. `bg-toolbar`, a `line` edge at their left, a 53px header with the title at the Section rank and a bare close button. Filters are a stretched segmented control under it. Rows are 52px with `hover-overlay`; states are status tags (open green, failed red, merged and closed grey, running the grey spinner). Not signed in, they show an empty state with Sign in…

### Status bar

Over the bottom bar, as in NovaFinder: `bg-toolbar`, `edge-t`, Meta rank, `tabular-nums`: "1,204 commits, 12 branches, 3 tags". The "HEAD → main" and "NovaGitX" text go: the branch bar shows the branch, the top bar the name.

### Welcome

An empty state (Nova › Cards, lists and empty states), centred: the logo at 48px, "Open a repository" at the Section rank, then Open (accent), Clone, New and "Clone from GitHub" as framed buttons in one row, `gap-3`. Recent repositories below as Nova list rows (`h-[52px]`), name at the Item rank, path at the Meta rank in the system mono, Remove as a bare row action.

### Settings

A page in place of the sidebar and main column, built like Lumia's (Jasper, 2026-12-05). The section list at the left (`w-48 bg-toolbar`, `px-3 pt-3`, 32px rows with a 16px icon, the current one `bg-accent text-on-accent`, the others `fg-secondary` → `fg` with no fill) jumps to a section and follows the scroll. Every section sits on one page in a centred `max-w-xl` column, `px-5 pt-5 pb-8`, sections `space-y-6`, each headed at the Section rank. The gear opens it, shows the on state and closes it (tooltip "Close"). ⌘, opens it too.

- **General:** "Show branches", In folders | Flat.
- **Appearance** (Nova › Custom themes, as in Lumia): "Show theme button" (a toggle; off, a "Choose theme" Light | Dark row appears), "Choose accent", and "Choose light base" or "Choose dark base" for the mode on screen. Each colour row: Default, Blue, Cyan, Green, Orange, Pink and Custom (Lumia's picker), a reset button once changed. The picks live in localStorage with the CSS they make, which `index.html` applies before the first paint; the main process gets the window colours with the mode. Last, "Choose interface size" (Nova › Settings › Interface size): 100%, 110%, 125% or 150%. The main process keeps it in `interface-size.json` in userData and applies it to the window. The View menu's zoom items and Cmd+Plus / Minus / 0 move it too.
- **GitHub:** a row per account (picture, login, Use, Sign out), Add account…, and the CI status setting as a toggle.
- **Git config:** "Edit config for", Repository | Global, then a row per key (the label, the key in mono under it, a text field), Save changes at the bottom right.
- **Commit template:** the file's path and Reload in a row, the template in a text area, Save template.
- **SSH keys:** a row per key with Copy; New key opens a captioned group with Cancel and Create key.
- **About** (Jasper, 2026-12-05, as in Lumia): "Version 1.0.5" (no date: NovaGitX has no release notes), and under it what the updater found: "Latest version", "Version 1.0.6 is downloading", "Version 1.0.6 is ready". Check (an icon button, installed builds only) checks at once; Restart with the new-things dot installs a downloaded update. The dot also sits on the Settings gear and the About entry in the list. The menu bar's Check for Updates… stays.
- **Keyboard:** as Lumia's Hotkeys: a folded group per kind of action, the keys as key caps. A click on the caps records ("Press keys", on strip, tooltip "Esc cancels"); a key in use is refused with "⇧⌘P is used by Pull. Change that one first." in red under the groups; a changed row gets a reset button left of its keys. No Reset all.

### Command palette

⌘K or the top bar's search field. Nova's dialog box near the top of the window: the search field, then menu rows in groups (Branches, Remote branches, Tags, Commits, Files, Actions) with captions at the Caption rank in `fg-tertiary`. The row under the pointer or the arrow keys is `elevated-hover` with `fg` text. Each row's hint at the right: "Check out", a hash in mono, or the action's current key.

### Merge editor

A wide dialog: the file's text in mono, each conflict as a block with Ours, Theirs, Both and "Both, theirs first", the two sides in the diff roles next to each other, and the result in a text area. The count "2 of 3 resolved" sits at the left of the buttons; Save and stage is the main action.

### Dialogs

Nova's dialog as written. Today's dialogs carry an X in the corner, a centred title on small screens and fade-zoom animations: all three go. Each title sits at the Section rank, and the main action names what happens ("Merge", "Create branch", "Push").

## Words

- **Things:** repository (never "repo" in the UI), branch, remote, tag, stash, commit, working tree, change. Git's own verbs as they are: pull, push, fetch, merge, rebase, cherry-pick, revert, reset, stash, pop.
- **Hashes** show 8 characters.
- **Toasts** (Nova › Words): today the app toasts failures and updates only. Failures start with "Couldn't" with git's message on line two: "Couldn't push", "Couldn't check out feat/login".
- **Progress:** "Pulling…", "Pushing…", "Fetching…", "Cloning…".
- **Updates:** "Checking for updates…", "Downloading NovaGitX 1.0.6…", "New update downloaded" with Restart (Nova's line), "NovaGitX is up to date", "Couldn't check for updates".
- **Tooltips:** one word plus the key: "Pull (⇧⌘P)", "Fetch (⇧⌘F)", "Settings (⌘,)".
- **Menus** end an item that opens a dialog with "…" ("Merge…"), as today.
- **Verbs:** "Check out" (two words) for the action, "checkout" only as a noun.
- **Dialog buttons** name what happens: "Create and check out", "Set upstream", "Add remote", "Add worktree", "Export patches", "Start rebase", "Start bisect", "Save and stage" (the merge editor), "Create pull request", "Create key". A dialog with nothing to cancel ends with Done; the report dialogs (Verify repository, Archive, .gitignore, Worktrees, Bisect, Git LFS) keep Close.
- **Dialog titles** in sentence case, no icon: "Manage remotes", "Manage stashes", "Compare branches", "Clean working tree", "Interactive rebase", "Verify repository (fsck)", "Sparse checkout".
- **Pickers** with nothing picked read "Pick a branch"; placeholders name the field without "…" ("Branch name", "WIP description", "Filter repositories").
- **Results inside a dialog** are message boxes: "Repository is healthy", "Found issues", "Archive saved", "Working tree cleaned", "Nothing to clean". Progress: "Removing…", "Pruning…", "Updating…", "Renaming…".
- **GitHub:** "Sign in to GitHub to use this panel" with Sign in…; "This repository's origin isn't on GitHub"; the device code dialog ends with Copy code and Open GitHub; accounts use "Use", "In use", "Sign out", "Sign out of all accounts".
- The native menu bar keeps Title Case (see Differs).
- No "successfully", no em dashes, no " · " dividers. Today's "Soft — keep staged" becomes "Soft (keep staged)".

## Extra colours

- **Graph lanes** (Jasper, 2026-12-05): six content colours for the lanes, `lane-1` to `lane-6`, written once in `index.css` for both themes and read at runtime by the SVG. They show the user's history, so they count as content. Today's macOS blue, green, orange, purple, pink and cyan get re-tuned in OKLCH to sit with Nova's status colours.
- **Ref pills** (Jasper, 2026-12-05): grey (`fg-secondary` on `hover-overlay`, the list-row tag pill) with a 14px icon for the kind: branch, cloud (remote), tag. The checked-out branch's pill is `bg-accent text-on-accent`.
- **Author avatars and repository tiles** (Jasper, 2026-12-05): initials on a grey tile (`elevated`, `line` ring, `fg-secondary` text). Today's hashed hues go.
- **Diff roles** (new, derived from the status pairs): `diff-add` = `success-subtle`, `diff-add-text` = `success-text`, `diff-del` = `danger-subtle`, `diff-del-text` = `danger-text`, and `diff-add-word` / `diff-del-word` one step stronger for changed words. Values land in `index.css` once measured.
- **File status tags:** Modified `warning`, Added `success`, Deleted `danger`, Renamed and Untracked `fg-secondary`, as in NovaFinder. No new roles.
- **CI status dots:** success, danger and warning pairs; pending is the grey spinner.

## Sign-off, icon and logo

- **Sign-off** (Jasper, 2026-12-05): "Made with love by devs in Hanoi and a pixel pusher in Berlin", the line Lumia and NovaFinder use.
- **App icon:** today's icon stays (`build/`, `resources/icon.png`, made by `scripts/gen-icons.mjs` and `scripts/regen-logo.mjs`). The Nova icon kit's (`~/Documents/SaaS/Nova/icons/out/novagitx/`) isn't approved yet (Jasper, 2026-12-05); once it is, copy it in as `icons/README.md` says and drop the two scripts.
- **Logo in the top bar:** today's `public/logo.png` at 30px until then (see Differs).

## Differs from Nova

| NovaGitX does | Nova says | Why |
|---|---|---|
| Diffs, hashes and paths use the system mono (`ui-monospace`: SF Mono, Consolas) | Manrope only; mono for count badges | Code needs fixed-width columns. Today's JetBrains Mono from Google Fonts goes. |
| Graph lanes keep six colours (Jasper, 2026-12-05) | Greyscale plus one accent | They draw the user's history (content), and lanes need telling apart. |
| Status bar with counts over the bottom bar | Bottom bar holds only the sign-off | Same as NovaFinder. |
| The top bar shows today's raster logo (`public/logo.png`), and the app keeps its current icon (Jasper, 2026-12-05) | The bare mark `logo.svg` from the Nova icon kit, and the kit's app icon | The kit's icons aren't approved yet. |
| The top bar's account menu switches the active GitHub account, besides Settings › GitHub's Use (Jasper, 2026-12-05) | All settings live on the Settings page | A quick switch where the GitHub controls are; the page keeps the full list. |
| Unified / Split for diffs sits in the details panel's bar and is remembered (Jasper, 2026-12-05) | All settings live on the Settings page | It changes the view you're looking at, like a filter, so it sits next to the diff. |
| The native menu bar keeps Title Case | Sentence case | macOS writes menu bar items in Title Case. |
| Diff text, commit messages and commit fields take a selection (`select-text`) (Jasper, 2026-12-05) | Only text fields take a selection | People copy lines out of a diff and words out of a commit message. Copy buttons cover a whole diff or hash, not a part. |
| Undo's tooltip names the action ("Undo checkout"), or "Commit or stash first" when it can't run (Jasper, 2026-12-05) | Tooltips are one word | "Undo" alone doesn't say what goes back, and the disabled state needs its reason. |
| First launch takes the Mac's appearance, then the moon / sun keeps the user's pick. No System mode | Two states, start dark | Same as Lumia and NovaFinder. Today's three-way Light / Dark / System cycle goes. |
| The updater still downloads updates on its own and installs on quit | A check isn't consent | Changing the updater is out of scope for a restyle. Raise before the next release. |
