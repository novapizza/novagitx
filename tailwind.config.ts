import type { Config } from "tailwindcss";

// Nova colour roles (src/renderer/index.css). Every colour class in the app
// names one of these.
const role = (name: string) => `var(--color-${name})`;

const NOVA = {
  background: role("background"),
  content: role("content"),
  toolbar: { DEFAULT: role("toolbar"), hover: role("toolbar-hover") },
  elevated: { DEFAULT: role("elevated"), hover: role("elevated-hover") },
  "hover-overlay": role("hover-overlay"),
  scrim: role("scrim"),
  line: { DEFAULT: role("line"), subtle: role("line-subtle"), strong: role("line-strong") },
  fg: {
    DEFAULT: role("fg"),
    secondary: role("fg-secondary"),
    tertiary: role("fg-tertiary"),
    disabled: role("fg-disabled"),
    faint: role("fg-faint"),
  },
  accent: {
    DEFAULT: role("accent"),
    hover: role("accent-hover"),
    text: role("accent-text"),
    "text-hover": role("accent-text-hover"),
  },
  "on-accent": role("on-accent"),
  focus: role("focus"),
  tooltip: { DEFAULT: role("tooltip"), ring: role("tooltip-ring") },
  "on-tooltip": role("on-tooltip"),
  danger: {
    DEFAULT: role("danger"),
    hover: role("danger-hover"),
    subtle: role("danger-subtle"),
    text: role("danger-text"),
    "text-hover": role("danger-text-hover"),
  },
  "on-danger": role("on-danger"),
  warning: {
    subtle: role("warning-subtle"),
    text: role("warning-text"),
    "text-hover": role("warning-text-hover"),
    line: role("warning-line"),
  },
  success: { subtle: role("success-subtle"), text: role("success-text") },
  // NovaGitX's own roles (design/STYLEGUIDE.md › Extra colours)
  lane: {
    1: role("lane-1"), 2: role("lane-2"), 3: role("lane-3"),
    4: role("lane-4"), 5: role("lane-5"), 6: role("lane-6"),
  },
  diff: {
    add: role("diff-add"),
    "add-text": role("diff-add-text"),
    "add-word": role("diff-add-word"),
    del: role("diff-del"),
    "del-text": role("diff-del-text"),
    "del-word": role("diff-del-word"),
  },
  white: "#ffffff",
  black: "#000000",
  transparent: "transparent",
  current: "currentColor",
  inherit: "inherit",
};

export default {
  darkMode: ["class"],
  content: ["./src/renderer/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    // Roles only: Tailwind's own palette is left out on purpose.
    colors: NOVA,
    extend: {
      fontFamily: {
        sans: ["Manrope", "sans-serif"],
        mono: ["ui-monospace", "SF Mono", "Menlo", "Consolas", "monospace"],
      },
      zIndex: {
        dialog: "60",
        "dialog-2": "70",
        toast: "80",
        menu: "100",
        drag: "200",
        tooltip: "1000",
      },
    },
  },
  plugins: [],
} satisfies Config;
