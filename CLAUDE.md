# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**perfect-dmj** — a tracker for landing Returnal's DMJ (dash → melee → jump) on PS5 as efficiently as possible, by macro or by hand. Executed as a static-prerendered TanStack Start app on GitHub Pages.

## Repository

- **Stack**: TanStack Start (React 19) + Tailwind CSS v4 (theme and utilities, no preflight) + TypeScript + Vite
- **Dev**: `npm run dev` (port 3000) · `npm run build` · `npm run preview`
- **Hosting**: GitHub Pages; `release.yml` (semantic release) calls `deploy.yml` (peaceiris → `gh-pages`)
- **Build output**: `dist/client/`; `BASE_PATH=/perfect-dmj/` while there is no custom domain

## Layout

- `src/routes/index.tsx` — the single page: hero (frame model + stages), plans, lab, trainer, facts, all routes, sources
- `src/content/options.ts` — every route by category, with verdicts and sources
- `src/content/plan.ts` — plans, effort ladder, stages, facts
- `src/content/code.ts` — starter code (Cronus GPC, ATtiny firmware, chiaki-ng patch)
- `src/lib/timing.ts` — frame math; the simulation is seeded so prerendered HTML and the browser agree
- `src/lib/store.ts` — `usePersisted`: one localStorage entry, read after mount
- `tools/chiaki-dmj/` — Mac helper that fires the DMJ through chiaki-ng from one controller button; `start.command` launches chiaki-ng with the SDL fixes plus the helper. Not part of the site build.

## Conventions

- The player's bindings are Dash R1, Melee Square, Jump L1. Every recipe on the page uses them.
- Research claims carry a source link; estimates are labelled as estimates.
