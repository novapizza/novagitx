// Holds two copies of colour roles equal to src/renderer/index.css:
// src/main/themeChrome.ts (Nova › Window chrome › Shared copy of values) and
// the DEFAULTS in src/renderer/lib/theme-colors.ts (Nova › Custom themes:
// with no pick, the app's default values apply untouched).
// Run: node scripts/check-theme-chrome.mjs
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/renderer/index.css', import.meta.url), 'utf8')
const ts = readFileSync(new URL('../src/main/themeChrome.ts', import.meta.url), 'utf8')

const block = (sel) => css.slice(css.indexOf(sel + ' {'), css.indexOf('\n}', css.indexOf(sel + ' {')))
const roleIn = (b, name) => b.match(new RegExp(`--color-${name}:\\s*([^;]+);`))?.[1].trim()
const chrome = (mode) => {
  const m = ts.match(new RegExp(`${mode}: \\{ background: '([^']+)', toolbar: '([^']+)', symbol: '([^']+)' \\}`))
  return m && { background: m[1], toolbar: m[2], symbol: m[3] }
}

let failed = false
for (const [mode, sel] of [['dark', ':root'], ['light', 'html.light']]) {
  const b = block(sel)
  const c = chrome(mode)
  if (!c) { console.error(`themeChrome.ts: no ${mode} entry`); failed = true; continue }
  for (const [key, role] of [['background', 'background'], ['toolbar', 'toolbar'], ['symbol', 'fg-secondary']]) {
    const want = roleIn(b, role)
    if (want?.toLowerCase() !== c[key].toLowerCase()) {
      console.error(`${mode}.${key} is ${c[key]}, index.css --color-${role} is ${want}`)
      failed = true
    }
  }
}
const tc = readFileSync(new URL('../src/renderer/lib/theme-colors.ts', import.meta.url), 'utf8')
for (const [mode, sel] of [['dark', ':root'], ['light', 'html.light']]) {
  const start = tc.indexOf(`  ${mode}: {`, tc.indexOf('export const DEFAULTS'))
  const body = tc.slice(start, tc.indexOf('\n  },', start))
  const b = block(sel)
  for (const [, key, value] of body.matchAll(/'([a-z-]+)': '([^']+)'/g)) {
    // Lumia-only roles (surface, fill, control, accent-subtle…) aren't in
    // this app's CSS; the dark block's value stands for both modes when
    // html.light doesn't override it.
    const want = roleIn(b, key) ?? roleIn(block(':root'), key)
    if (want === undefined) continue
    if (want.replace(/\s/g, '').toLowerCase() !== value.replace(/\s/g, '').toLowerCase()) {
      console.error(`theme-colors.ts DEFAULTS.${mode}['${key}'] is ${value}, index.css has ${want}`)
      failed = true
    }
  }
}

if (failed) process.exit(1)
console.log('themeChrome.ts and theme-colors.ts DEFAULTS match index.css')
