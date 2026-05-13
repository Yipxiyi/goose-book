# Goose Book Project Brief

## Purpose

Goose Book is an AI-native reading and publishing web app. It turns curiosity
into layered stories and is moving toward a warmer author-first publishing
space built around books, shelves, Reader, Workspace, and GooseHub.

## Current Product Direction

- Core offer: `Turn curiosity into books`.
- Product identity: warm digital bookshelf and writing room, not chat UI.
- Primary users: readers, curious learners, personal authors, and AI-assisted
  writers.
- Main surfaces: Home, Explore, Reader, Library, Goose Workspace, Journey,
  GooseHub, Settings, and public share pages.

## Technical Shape

- Framework: Next.js App Router, React, TypeScript.
- Styling: Tailwind CSS with Goose Book design tokens.
- State: Zustand stores.
- Storage: IndexedDB for stories/history/token usage, LocalStorage for
  preferences and encrypted BYOK model config.
- Sync and publishing: optional Supabase sync, public share bundles, and
  GooseHub registry APIs.
- Deployment: Cloudflare Pages / OpenNext-compatible build path.
- Release workflow: default to PR-based release branches, then merge to `main`,
  push a `v*` tag, verify Deploy / Release workflows, verify Cloudflare Pages
  production, and update GitHub Release notes in the concise OpenArc
  `Added` / `Changed` / `Other` / `Full Changelog` style. Direct `main` release
  requires explicit user instruction.

## Source Of Truth

Read these first for normal repository work:

1. `AGENTS.md`
2. `docs/PROJECT_BRIEF.md`
3. `docs/CODE_STYLE.md`
4. `docs/TASKS.md`

Read these when the task touches the relevant area:

- Product requirements: `docs/PRD.md`
- Technical behavior or data contracts: `docs/SPEC.md`
- Architecture and module boundaries: `docs/ARCHITECTURE.md`
- UI, interaction, layout, motion, or visual assets: `docs/DESIGN.md`
- Brand language, tone, and identity assets: `docs/BRAND.md`
- AI-assisted change history: `docs/CHANGELOG_AI.md`
- Cloud sync details: `docs/SUPABASE_SYNC.md`
- Versioned release specs: `docs/specs/`
- Existing implementation plans: `docs/plans/`

## OpenArc Migration Status

This repository already has strong governance docs. The current OpenArc
migration is a physical structure migration:

- Keep canonical docs in place.
- Store versioned specs in `docs/specs/`.
- Store implementation plans in `docs/plans/`.
- Store source assets in `docs/assets/`.
- Preserve legacy root PRD/SPEC files in `docs/archive/legacy/`.
- Keep `docs/archive/` outside the default reading path.

See `docs/MIGRATION_OPENARC.md` for the current mapping and unresolved
decisions.

## Hard Constraints

- Preserve local-first and BYOK privacy assumptions.
- Do not introduce dependencies without confirmation.
- Do not rewrite source-of-truth docs when a patch is enough.
- Do not create parallel asset systems outside `docs/assets/` and `public/`.
- Keep Reader quiet and Workspace book-centered.
- Mark unknowns as `TBD` instead of inventing product or architecture facts.
