# Goose Book Versioned Delivery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Read the versioned Goose Book specs, implement the product sequentially from `v0.1.0` upward, run code review and verification for each version, then push that version to GitHub before starting the next one.

**Architecture:** Keep the current Next.js App Router + Zustand + browser-storage architecture intact, and evolve it version-by-version without patch stacking. Treat `v0.1.0` as the foundation pass that normalizes storage, settings, language preferences, token accounting, and version/runtime diagnostics. Add architecture checkpoints before versions whose requirements conflict with the current static-export deployment model or require new infrastructure.

**Tech Stack:** Next.js 14, React 18, TypeScript, Tailwind CSS, Zustand, IndexedDB via `idb`, LocalStorage, browser-only BYOK LLM calls, GitHub remote `origin`.

---

## Delivery Rules

- [ ] Follow `AGENTS.md`, `docs/PRD.md`, `docs/SPEC.md`, `docs/CODE_STYLE.md`, `docs/ARCHITECTURE.md`, and `docs/TASKS.md` before each version starts.
- [ ] Do not overwrite existing unrelated user changes, including the current edits in `docs/TASKS.md` and the untracked `docs/goose-book-versioned-specs/` files.
- [ ] Do not begin the next version until the current version has:
  - [ ] implementation finished,
  - [ ] verification commands run fresh,
  - [ ] code review completed with no unresolved findings,
  - [ ] `docs/CHANGELOG_AI.md` updated,
  - [ ] changes committed and pushed to GitHub.
- [ ] When a version requires a new dependency, server runtime, or non-trivial architecture shift, stop at that version boundary and confirm the exact path before implementation.

## Current Repository Facts

- [ ] Current branch is `main`.
- [ ] Current remote is `origin https://github.com/Yipxiyi/goose-book.git`.
- [ ] Current app is statically exported through [`next.config.js`](/Users/janzo/Developer/Goose%20Book/next.config.js) with `output: "export"`.
- [ ] Current code only models story language as `zh | en` in [`src/types/story.ts`](/Users/janzo/Developer/Goose%20Book/src/types/story.ts) and [`src/types/user.ts`](/Users/janzo/Developer/Goose%20Book/src/types/user.ts).
- [ ] Current settings UI only supports one LLM config in [`src/app/settings/page.tsx`](/Users/janzo/Developer/Goose%20Book/src/app/settings/page.tsx).
- [ ] Current persistence layer writes directly to IndexedDB helpers in [`src/lib/storage/indexeddb.ts`](/Users/janzo/Developer/Goose%20Book/src/lib/storage/indexeddb.ts) with no fallback chain.
- [ ] Current token accounting is incomplete: generation flow stores partial token data on the story object, while reader-side layer generation writes zeroed token usage rows.

## Version Roadmap

1. `v0.1.0` Foundation UX and Quality
2. `v0.2.0` Import, Share, and Narrative Styles
3. `v0.3.0` Daily Curiosity and Journal
4. `v0.4.0` Knowledge Graph and Learning Paths
5. `v0.5.0` Deep Exploration
6. `v0.6.0` Export Pro
7. `v0.7.0` Cloud and PWA

## Version Gates

### Common Implementation Gate

- [ ] Diff is scoped to the current version spec only.
- [ ] Shared types, stores, services, and UI text stay internally consistent.
- [ ] Existing routes `/`, `/explore`, `/reader`, `/settings` still build and render.

### Common Verification Gate

- [ ] Run the relevant type/lint/build/test commands for the touched surface.
- [ ] Run a browser-level sanity pass for the affected flows.
- [ ] Check `git diff --check`.

### Common Review Gate

- [ ] Review changed files for regressions, incomplete states, stale copy, and dead code.
- [ ] Verify the implemented behavior against the exact version spec items.
- [ ] Resolve review findings before commit.

### Common Release Gate

- [ ] Update [`docs/CHANGELOG_AI.md`](/Users/janzo/Developer/Goose%20Book/docs/CHANGELOG_AI.md) with the version changes and verification notes.
- [ ] Create a version-scoped commit.
- [ ] Push the branch to GitHub.
- [ ] Record the pushed commit hash in the working notes before moving on.

## Task 1: Implement `v0.1.0` Foundation UX and Quality

**Primary files likely to modify**

- `src/types/story.ts`
- `src/types/user.ts`
- `src/lib/i18n/index.ts`
- `src/lib/i18n/translations.ts`
- `src/constants/layers.ts`
- `src/lib/storage/localstorage.ts`
- `src/lib/storage/indexeddb.ts`
- `src/lib/storage/index.ts`
- `src/lib/stores/preferencesStore.ts`
- `src/lib/stores/storyStore.ts`
- `src/lib/services/llm.ts`
- `src/lib/services/storyEngine.ts`
- `src/app/explore/page.tsx`
- `src/app/reader/page.tsx`
- `src/app/settings/page.tsx`
- `src/components/layout/Navigation.tsx`
- `src/components/layout/ClientLayout.tsx`
- `docs/CHANGELOG_AI.md`

### 1A. Foundation model and storage normalization

- [ ] Expand story-language preference from `zh | en` to a spec-aligned model that supports:
  - follow UI language,
  - Simplified Chinese,
  - Traditional Chinese,
  - English,
  - Japanese,
  - Korean,
  - Spanish,
  - French,
  - German,
  - Italian,
  - Portuguese,
  - Indonesian,
  - Thai,
  - Vietnamese,
  - Arabic,
  - Russian.
- [ ] Keep UI language scope unchanged unless the version spec explicitly expands it.
- [ ] Refactor language instructions so story generation consumes the new preference model without breaking existing history records.
- [ ] Introduce a unified storage mode abstraction with fallback order `IndexedDB -> LocalStorage -> Memory`.
- [ ] Surface the active storage mode to the app so settings can display it.

### 1B. Preferences and runtime diagnostics

- [ ] Move the theme switcher into the navigation bar and keep `light`, `dark`, and `system` behavior persisted through `preferencesStore`.
- [ ] Keep a display summary in settings instead of making settings the only theme entry point.
- [ ] Add a version/runtime status section above API configuration that reads:
  - app version,
  - environment,
  - storage mode,
  - API status,
  - active provider/model,
  - last API test time.
- [ ] Source the app version from one place only.

### 1C. API profile system

- [ ] Replace the single encrypted `LLMConfig` storage model with a multi-profile model while preserving encryption for secrets.
- [ ] Support add, edit, delete, test, activate, and collapse-summary behavior for profiles.
- [ ] Ensure story generation always uses the active profile.
- [ ] Show a clear blocked state in explore when no active profile exists.

### 1D. Reading-depth and language UX

- [ ] Localize default reading-depth labels and descriptions in settings.
- [ ] Add lightweight layer guidance in the reader layer switcher.
- [ ] Rename settings copy from story language to story language preference.

### 1E. Token accounting repair

- [ ] Introduce a unified token usage record shape with provider, model, story id, input, output, total, estimated flag, and timestamp.
- [ ] Capture provider-returned usage when available.
- [ ] Fall back to estimation when usage is absent.
- [ ] Record token usage both for initial story generation and additional layer generation.
- [ ] Replace the current zero-token writes with real accounting.
- [ ] Update settings to show current request, today, month, and cumulative summaries.

### 1F. Backup, restore, and performance baseline

- [ ] Add local backup export for the app's persisted data.
- [ ] Add restore with preview and merge/overwrite modes.
- [ ] Add a lightweight large-list strategy for history and favorites, either pagination or virtualization.
- [ ] Add page transition motion that respects `prefers-reduced-motion`.

### 1G. Test and review baseline

- [ ] If dependency policy allows, add the minimum test setup for unit and E2E coverage required by the version spec.
- [ ] If dependency policy does not allow new test dependencies yet, stop before that sub-scope and get confirmation.
- [ ] Run the agreed v0.1 verification commands.
- [ ] Perform code review on the v0.1 diff and clear findings.
- [ ] Update changelog, commit, and push.

## Task 2: Architecture checkpoint before `v0.2.0`

**Why this checkpoint exists**

- `v0.2.0` requires URL fetching, public share links, and dynamic Open Graph cards.
- The repository is currently configured for static export, which cannot by itself provide secure server-side fetching or durable public share endpoints.

**Decision to make before implementation**

- [ ] Confirm whether `v0.2.0` may introduce:
  - Next.js server runtime or route handlers,
  - an external backend such as Supabase or Cloudflare Worker,
  - new dependencies for extraction and OG generation.

**Only after confirmation**

- [ ] Implement link import and safe URL validation.
- [ ] Implement share-link creation and revocation.
- [ ] Implement OG metadata and image generation.
- [ ] Implement custom narrative styles and import/export.
- [ ] Run review, changelog, commit, and push.

## Task 3: Implement `v0.3.0` Daily Curiosity and Journal

**Primary files likely to modify**

- `src/app/page.tsx`
- `src/app/settings/page.tsx`
- `src/lib/stores/storyStore.ts`
- `src/lib/storage/indexeddb.ts`
- `src/types/story.ts`
- new journal/profile/topic-pool support files under `src/lib/` or `src/constants/`

- [ ] Replace the fixed daily curiosity picker with a spec-aligned recommendation source.
- [ ] Add a local curated topic pool and no-repeat window.
- [ ] Add curiosity journal persistence and browsing.
- [ ] Add lightweight interest-profile summarization.
- [ ] Add user feedback signals to stories and reuse them in future generation/recommendation prompts.
- [ ] Verify, review, changelog, commit, and push.

## Task 4: Implement `v0.4.0` Knowledge Graph and Learning Paths

- [ ] Add graph node and edge persistence models.
- [ ] Build a graph reconstruction path from local story, tag, and curiosity-link data.
- [ ] Add graph views with mobile-safe fallback behavior.
- [ ] Add path-review and markdown export support.
- [ ] Add learning-path generation MVP without eager full-story generation.
- [ ] Verify, review, changelog, commit, and push.

## Task 5: Implement `v0.5.0` Deep Exploration

- [ ] Rework `Gaggle` from a long-form text blob into a structured chapter flow.
- [ ] Add outline-first generation and chapter regeneration.
- [ ] Implement `V-Formation` as branch-map-first exploration, not one-shot long text generation.
- [ ] Add pause, continue, and token-budget controls for deep modes.
- [ ] Integrate deep-mode state with graph/journal persistence where required by spec.
- [ ] Verify, review, changelog, commit, and push.

## Task 6: Architecture checkpoint before `v0.6.0`

- [ ] Confirm whether `v0.6.0` may add export dependencies for standard EPUB and enhanced PDF.
- [ ] Confirm whether Kindle-specific output stays client-side or is deferred.

**Only after confirmation**

- [ ] Upgrade export service for standards-compliant EPUB where approved.
- [ ] Upgrade PDF export fidelity where approved.
- [ ] Add batch export flows and size preview.
- [ ] Verify, review, changelog, commit, and push.

## Task 7: Architecture checkpoint before `v0.7.0`

- [ ] Confirm whether `v0.7.0` may add:
  - PWA manifest and service worker support,
  - Supabase dependencies and cloud auth,
  - sync conflict-resolution UI and storage changes.

**Only after confirmation**

- [ ] Implement installable PWA support.
- [ ] Implement offline caching rules and fallback behavior.
- [ ] Implement cloud sync with no plaintext API key upload.
- [ ] Implement conflict handling and post-login merge flow.
- [ ] Verify, review, changelog, commit, and push.

## Per-Version Verification Commands

- [ ] Base static build check: `npm run build`
- [ ] Diff hygiene check: `git diff --check`
- [ ] Add `npm run lint` once the repository has a working lint command path.
- [ ] Add `npm run test` and `npm run e2e` only when their setups are actually introduced.

## Review Checklist Before Every Push

- [ ] Every explicit requirement in the current version spec maps to a code path or is explicitly blocked pending confirmation.
- [ ] No leftover placeholder copy, debug UI, dead branches, or one-off patch logic.
- [ ] Shared types, storage records, and translation keys are consistent across stores, services, and UI.
- [ ] No static-export-incompatible implementation was added without an explicit architecture decision.

## First Execution Slice

When execution begins, start with `v0.1.0` in this order:

1. Language preference model and prompt wiring.
2. Storage abstraction and active storage mode.
3. Multi-profile API configuration data model.
4. Navigation theme switcher and settings diagnostics section.
5. Token accounting rewrite.
6. Backup/restore and large-list handling.
7. Tests, review, changelog, commit, push.
