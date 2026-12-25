# CKSI Project — Agent Rules

## Project
- Next.js App Router, TypeScript, Tailwind CSS
- This is a UI-first rework. Do NOT modify API routes, 
  database logic, or backend files unless explicitly asked.
- Work page by page, component by component. Never refactor 
  multiple pages in one task.

## Design System
- Full design spec is in DESIGN.md — read it before every task
- Brand colors: Red #E24B4A / Light Blue #EFF8FD / 
  Grey #6B7280 / Warm White #FAF8F5 / Near Black #1C1917
- Headlines: DM Serif Display (serif)
- Body + UI: Plus Jakarta Sans (sans-serif)
- Never use pure white (#FFFFFF) as a page background — 
  use #FAF8F5 (warm white) instead
- Never use pure black for text — use #1C1917
- Red is used ONLY for: primary buttons, stat numbers, 
  eyebrow labels, key accents. Never as a section background.

## Component Rules
- Build every UI element as a named, reusable component
- Client components ("use client") only where interactivity 
  is strictly needed — forms, accordions, animations
- Server components by default everywhere else
- No inline styles — Tailwind classes only
- No third-party component libraries (no shadcn, no MUI) 
  unless already in the project

## Tailwind Config
- Extend the config with CKSI brand tokens — do not use 
  arbitrary values like bg-[#E24B4A] everywhere. 
  Define them as: colors.cksi.red, colors.cksi.blue, etc.

## What Not To Touch
- /api/* routes
- /lib/db or any database files  
- Authentication logic
- Environment variables
- package.json (ask before adding dependencies)

## After Each Task
Check from the cheapest step up, and stop at the first failure:

1. `npm run typecheck` (incremental: repeat runs take about half as long)
2. `npx eslint <changed files>`, not the whole repo
3. `npx vitest run <related test files>`; the full suite only before a pull request
4. UI changes only: check the pages you touched with the page checker
   (below), including mobile at 375px. Confirm fonts load from
   next/font/local (the files in public/cksi), not from Google.
5. `npm run build` once, before opening the pull request, not after every edit

## Compute Budget
Past sessions spent most of their tool time on repeated builds and
throwaway screenshot scripts, not on the work itself.

- One server at a time. Start `npm run dev` only for UI work, reuse it
  between edits, and stop it when you finish.
- Check pages with `npm run -s check:pages -- /path [/path ...]` (`-s` stops
  npm echoing the command, which would print any query values in full). It drives one
  headless Chrome, reports status, console errors and horizontal overflow
  at 1440px and 375px, and exits 1 on any problem. Add
  `--widths 375,768,1024,1440` for a full responsive pass.
- Read the text report first. Add `--shots <dir>` only for the pages you
  need to see, and re-shoot only pages you changed. Use `--full` only when
  the layout below the fold matters.
- Don't write new Playwright or screenshot scripts, fixed sleeps or
  per-page browser launches; extend `scripts/agent/page-check.mjs` instead.
- Before reading a screenshot, shrink it (`sips -Z 1200 <file>` on macOS).
  Don't re-read an image you have already seen.
- Don't copy the repository to build it in isolation; use a git worktree.
- Don't commit large media you didn't mean to add: `public/cksi` is
  already 64 MB, and big pushes time out.
