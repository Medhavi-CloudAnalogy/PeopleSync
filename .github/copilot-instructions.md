# PeopleSync – Copilot instructions

## Theming (light + dark) — required for every page/component
- The app supports light and dark themes (`.dark` class on `<html>`, tokens in `client/src/app/globals.css`).
- NEVER hardcode dark-only colors (`bg-[#0a1526]`, `border-[#14233c]`, `text-white`, `text-slate-*`, etc.) in pages/components.
- Use semantic tokens: `bg-background`, `bg-card`, `bg-muted`, `bg-popover`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary/10`.
- Accent/link colors must work on both themes, e.g. `text-sky-600 dark:text-[#38bdf8]`.
- `text-white` is only allowed on solid colored backgrounds (primary buttons, badges).
- Chart/track colors must be theme-neutral (e.g. `rgba(128,128,128,0.22)`) or use CSS variables.
- Always verify new pages in BOTH light and dark mode before finishing.
