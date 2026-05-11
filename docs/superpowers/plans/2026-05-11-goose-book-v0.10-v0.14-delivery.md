# Goose Book v0.10-v0.14 Delivery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Goose Book v0.10 through v0.14 sequentially, with code review and live deployment verification after each major version before starting the next one.

**Architecture:** Keep the current Next.js 14 App Router, React 18, TypeScript, Tailwind, Zustand, IndexedDB/LocalStorage, BYOK-first architecture. Treat v0.10 as the book/workspace foundation, then layer public share, registry, discovery, and remix capabilities on top of the same book metadata model instead of building parallel systems.

**Tech Stack:** Next.js 14, React 18, TypeScript strict mode, Tailwind CSS, Zustand, IndexedDB via `idb`, LocalStorage, Supabase optional sync, Cloudflare Pages/OpenNext deployment.

---

## Source Documents Read

- `AGENTS.md`
- `docs/PRD.md`
- `docs/SPEC.md`
- `docs/CODE_STYLE.md`
- `docs/ARCHITECTURE.md`
- `docs/TASKS.md`
- `docs/DESIGN.md`
- `docs/BRAND.md`
- `docs/goose-book-versioned-specs/goose-book-v0.10-goose-workspace-spec.md`
- `docs/goose-book-versioned-specs/goose-book-v0.11-public-share-spec-expanded.md`
- `docs/goose-book-versioned-specs/goose-book-v0.12-goosehub-registry-spec-expanded.md`
- `docs/goose-book-versioned-specs/goose-book-v0.13-trending-and-curation-spec-expanded.md`
- `docs/goose-book-versioned-specs/goose-book-v0.14-remix-and-open-publishing-spec-expanded.md`

## Current Repository Facts

- Current branch: `main`.
- Current app version in `package.json`: `0.9.6`.
- Current deployment path uses OpenNext for Cloudflare through `npm run cf:pages:bundle` and `wrangler.worker.jsonc`.
- Current working tree already contains user/spec changes:
  - Modified: `docs/PRD.md`
  - Modified: `docs/CHANGELOG_AI.md`
  - Untracked: v0.10-v0.14 spec files under `docs/goose-book-versioned-specs/`
- Existing code already includes some post-v0.7 foundations:
  - Reader pagination, bookmarks, reading progress, reader settings
  - Story covers, shelves, library/profile routes
  - Deep exploration services
  - Share route/API prototype backed by local `.goose-book-data`
  - Optional Supabase sync and Cloudflare/OpenNext config

## Design And Brand Constraints

- Non-reader surfaces must feel warm, rounded, collectible, playful, editorial, and indie.
- Reader and public reading pages must become quieter: high readability, less toy-like visual noise, more Kindle/Apple Books/Readwise Reader.
- Default site typography remains JiangChengYuanTi for UI. Reader defaults to multilingual serif.
- Use Phosphor Icons for system UI where possible.
- Do not create random asset trees. New project assets belong under the canonical asset system already represented by `docs/Assets/` and existing `public/brand/`.
- Avoid SaaS/dashboard/productivity language. Use publishing, books, author, library, collection, discovery, and world language.

## Global Version Gate

Every version must complete this sequence before the next version starts:

- [ ] Preflight: `git status --short`
- [ ] Confirm no unrelated user changes are staged.
- [ ] Re-read the exact version spec and affected repo docs.
- [ ] Implement only the current version scope.
- [ ] Run verification:
  - [ ] `npm run lint`
  - [ ] `npm run test`
  - [ ] `npm run build`
  - [ ] `npm run cf:pages:bundle`
  - [ ] `git diff --check`
- [ ] Run browser verification for affected routes.
- [ ] Code review the diff as a reviewer, not as the implementer.
- [ ] Fix all review findings or explicitly record why a finding is invalid.
- [ ] Update `docs/CHANGELOG_AI.md`.
- [ ] Bump `package.json` to the release version.
- [ ] Commit only version-scoped files.
- [ ] Push to GitHub.
- [ ] Verify Cloudflare Pages production:
  - [ ] `npx --cache .npm-cache wrangler pages deployment list --project-name goose-book`
  - [ ] Confirm newest production deployment is `Active` and points at the pushed commit.
  - [ ] `curl -I https://goose-book.pages.dev`
  - [ ] Browser smoke test the release-visible routes.

If `npm run build` passes but `npm run cf:pages:bundle` fails, treat that as a release blocker. Do not push and continue.

## Version Dependency Chain

v0.10 is the foundation. It must create the durable book/workspace model that later versions reuse.

v0.11 depends on v0.10 book metadata, author identity, cover, chapter, visibility, and public reader surfaces.

v0.12 depends on v0.11 publishing metadata and bundles. It should introduce registry abstractions without storing private drafts or raw writing memory centrally.

v0.13 depends on v0.12 registry entries and public analytics signals. It should curate metadata, not build a social feed.

v0.14 depends on v0.10 workspace import/fork capability and v0.12 registry lineage metadata.

## v0.10 - Goose Workspace And Reader Stability

**Product outcome:** Goose Book shifts from story generation into author-first book creation. Creating or editing a book should enter a writing workspace, and Reader should behave like a stable book reader.

**Likely files:**

- Create: `src/app/workspace/page.tsx`
- Create: `src/components/workspace/WorkspaceShell.tsx`
- Create: `src/components/workspace/ChapterListPanel.tsx`
- Create: `src/components/workspace/WritingCanvas.tsx`
- Create: `src/components/workspace/AgentControlPanel.tsx`
- Create: `src/lib/services/writingPipeline.ts`
- Create: `tests/unit/writingPipeline.test.ts`
- Modify: `src/types/story.ts`
- Modify: `src/types/user.ts`
- Modify: `src/lib/stores/storyStore.ts`
- Modify: `src/lib/storage/indexeddb.ts`
- Modify: `src/app/explore/page.tsx`
- Modify: `src/app/reader/page.tsx`
- Modify: `src/app/settings/page.tsx`
- Modify: `src/components/layout/Navigation.tsx`
- Modify: `src/lib/i18n/translations.ts`

**Implementation tasks:**

- [ ] Add first-class book/workspace types:
  - `BookProject`
  - `BookChapterDraft`
  - `StoryBible`
  - `WriterMemory`
  - `WritingGenre`
  - `WritingPipelineStage`
  - `WorkspaceGenerationSettings`
- [ ] Store book projects in IndexedDB with LocalStorage/memory fallback behavior consistent with existing storage patterns.
- [ ] Add a `/workspace?id=<bookId>` route with three columns:
  - left: chapters, structure, Story Bible, character/world notes
  - center: writing canvas
  - right: AI agent controls, genre, tone, pacing, rewrite tools
- [ ] Add entry points:
  - Edit Book from existing reader/library/book surfaces
  - Create Book flow that enters workspace directly
- [ ] Move current-book generation controls out of Settings and into Workspace:
  - narrative style
  - tone
  - pacing
  - creativity/temperature
  - dialogue density
  - character density
- [ ] Keep Settings focused on account/sync/language/appearance.
- [ ] Implement genre-aware prompt planning in `writingPipeline.ts` for:
  - Novel
  - Memoir
  - Essay
  - Biography
  - Travel Journal
  - Philosophy Notebook
  - Children's Story
  - Literary Fiction
- [ ] Add anti-AI-flavor prompt constraints:
  - avoid robotic transitions
  - avoid repetitive sentence structures
  - avoid motivational cliches
  - avoid `In conclusion`
  - preserve literary rhythm and authored imperfection
- [ ] Upgrade Reader stability:
  - chapter parsing must produce stable IDs
  - progress restore must prefer chapter/page/layer state over raw scroll only
  - mobile spacing must be readable at narrow widths
  - dark mode contrast must be checked in Reader specifically
  - large Markdown should render through existing chunked renderer paths
- [ ] Add unit tests for genre pipeline output and stable chapter parsing.
- [ ] Add Playwright smoke flow:
  - create book
  - enter workspace
  - edit chapter text
  - open reader
  - restore reading progress

**Code review focus:**

- Workspace must not become a chat UI.
- Workspace must not duplicate Settings state into a second source of truth.
- Reader typography must preserve the JiangChengYuanTi UI / serif Reader split.
- Book project storage must not upload API keys or private writing memory.

**Release gate:** version `0.10.0`.

## v0.11 - Public Share Pages

**Product outcome:** Users can publish books as calm, literary, shareable public artifacts with author identity and static/cache-friendly reading pages.

**Likely files:**

- Create: `src/components/publishing/PublishDialog.tsx`
- Create: `src/components/share/PublicReaderShell.tsx`
- Create: `src/components/share/AuthorCard.tsx`
- Create: `src/lib/services/publishing.ts`
- Create: `src/lib/services/publicBundle.ts`
- Create: `tests/unit/publishing.test.ts`
- Modify: `src/types/story.ts`
- Modify: `src/types/user.ts`
- Modify: `src/app/share/[id]/page.tsx`
- Modify: `src/app/api/shares/route.ts`
- Modify: `src/app/api/shares/[id]/route.ts`
- Modify: `src/app/api/shares/[id]/og/route.ts`
- Modify: `src/lib/server/shareStore.ts`
- Modify: `src/app/reader/page.tsx`
- Modify: `src/lib/i18n/translations.ts`

**Implementation tasks:**

- [ ] Replace the current local-file share prototype with a deployment-compatible share storage strategy.
- [ ] Add visibility modes:
  - private
  - unlisted
  - public
- [ ] Add publish metadata:
  - title
  - subtitle
  - author
  - genre
  - reading time
  - publish date
  - cover
  - visibility
  - bundle URL or stored snapshot reference
- [ ] Add lightweight author identity:
  - display name
  - avatar
  - bio
  - writing themes
- [ ] Build Publish dialog from Reader/Workspace.
- [ ] Upgrade `/share/[id]` into a public reader:
  - hero with cover/title/subtitle/author/read time/genre/date
  - chapter navigation
  - reading progress
  - focus mode
  - author card
  - related books placeholder from local/public metadata
  - share actions
- [ ] Upgrade OG output to match the brand:
  - cover/title/subtitle/author
  - warm editorial style
  - no generic SaaS card
- [ ] Add report action UI as lightweight metadata capture or mailto fallback if no moderation backend exists.
- [ ] Keep public pages cacheable and avoid expensive SSR paths where possible.
- [ ] Add tests for publish metadata validation and visibility behavior.

**Code review focus:**

- No private drafts, API keys, or Writer Memory in public share records.
- Share pages must be literary and calm, not engagement/feed UI.
- Server storage must work on Cloudflare/OpenNext, not only local Node fs.

**Release gate:** version `0.11.0`.

## v0.12 - GooseHub Registry

**Product outcome:** GooseHub becomes a metadata-first public registry for AI-native books, keeping full-text hosting decentralized and low cost.

**Likely files:**

- Create: `src/app/goosehub/page.tsx`
- Create: `src/app/author/[id]/page.tsx`
- Create: `src/components/goosehub/RegistrySearch.tsx`
- Create: `src/components/goosehub/RegistryBookCard.tsx`
- Create: `src/lib/services/bookBundle.ts`
- Create: `src/lib/services/registry.ts`
- Create: `tests/unit/bookBundle.test.ts`
- Create: `tests/unit/registry.test.ts`
- Modify: `src/types/story.ts`
- Modify: `src/lib/storage/indexeddb.ts`
- Modify: `src/lib/i18n/translations.ts`
- Modify: `src/components/layout/Navigation.tsx`

**Implementation tasks:**

- [ ] Define bundle format:
  - `manifest.json`
  - `book.json`
  - `chapters/`
  - `assets/`
  - `cover.svg` or existing generated cover
- [ ] Implement bundle export from a public book.
- [ ] Implement manifest validation:
  - title
  - version
  - author
  - genres
  - chapter index
  - compatibility version
  - language
  - bundle URL
- [ ] Add registry entry types:
  - title
  - description
  - cover URL
  - author
  - bundle URL
  - tags
  - version
  - language
  - visibility/indexing state
- [ ] Add local registry index MVP that can later map to official registry, GitHub, Gist, Pages, Vercel, or self-hosted targets.
- [ ] Add `/goosehub` searchable registry page:
  - search by title
  - search by author
  - filter by tags
  - filter by genre
  - filter by language
- [ ] Add basic author pages using published works metadata.
- [ ] Add submission flow from Publish dialog:
  - generate bundle
  - validate manifest
  - validate metadata
  - submit or save registry entry
  - index book
- [ ] Ensure registry never stores:
  - private drafts
  - raw AI memory
  - unpublished assets
  - API keys

**Code review focus:**

- Registry must stay metadata-first.
- Do not introduce heavy centralized content storage.
- Bundle validation errors must be explicit and recoverable.

**Release gate:** version `0.12.0`.

## v0.13 - Trending And Editorial Curation

**Product outcome:** Goose Book adds calm discovery and editorial curation without turning into a social feed.

**Likely files:**

- Create: `src/app/discover/page.tsx`
- Create: `src/components/discovery/TrendingShelf.tsx`
- Create: `src/components/discovery/EditorialCollection.tsx`
- Create: `src/lib/services/discovery.ts`
- Create: `tests/unit/discovery.test.ts`
- Modify: `src/types/story.ts`
- Modify: `src/lib/services/registry.ts`
- Modify: `src/app/goosehub/page.tsx`
- Modify: `src/components/layout/Navigation.tsx`
- Modify: `src/lib/i18n/translations.ts`

**Implementation tasks:**

- [ ] Add lightweight public analytics metadata:
  - reads
  - completion rate
  - saves
  - rereads
  - shares
- [ ] Implement trending formula that favors:
  - completion rate
  - saves
  - rereads
  - shares
- [ ] Keep raw views and clicks as weak signals.
- [ ] Add anti-slop signals:
  - repetitive structures
  - mass uploads
  - template spam
  - low completion rates
- [ ] Add editorial collection types:
  - Weekly Picks
  - Experimental
  - Literary
  - Hidden Gems
- [ ] Add `/discover` with sections:
  - Trending
  - New
  - Editorial
  - Genres
  - Themes
- [ ] Avoid infinite-scroll/feed mechanics. Use shelves, collections, and bounded sections.
- [ ] Add moderation state fields:
  - listed
  - delisted
  - editorially suppressed
  - report count
  - manual review state
- [ ] Add tests for ranking stability and anti-clickbait weighting.

**Code review focus:**

- Discovery must not reward spammy view volume.
- UI must feel like bookstore/library browsing, not a dashboard or social app.
- No real-time expensive infrastructure.

**Release gate:** version `0.13.0`.

## v0.14 - Remix And Open Publishing

**Product outcome:** Public books can be forked/remixed into Workspace with attribution, permissions, and lineage.

**Likely files:**

- Create: `src/components/remix/RemixDialog.tsx`
- Create: `src/components/remix/LineagePanel.tsx`
- Create: `src/lib/services/remix.ts`
- Create: `tests/unit/remix.test.ts`
- Modify: `src/types/story.ts`
- Modify: `src/lib/services/registry.ts`
- Modify: `src/lib/services/bookBundle.ts`
- Modify: `src/app/share/[id]/page.tsx`
- Modify: `src/app/workspace/page.tsx`
- Modify: `src/lib/stores/storyStore.ts`
- Modify: `src/lib/i18n/translations.ts`

**Implementation tasks:**

- [ ] Add remix permission modes:
  - no remix
  - remix allowed
  - attribution required
  - shared universe allowed
- [ ] Add lineage metadata:
  - original author
  - source book
  - source registry entry
  - remix lineage
  - fork chain
- [ ] Add supported remix types:
  - alternate ending
  - perspective shift
  - shared universe extension
  - prose rewrite
  - translation remix
- [ ] Add Fork action on public book pages when permissions allow.
- [ ] Duplicate public book into local Workspace as a new book project.
- [ ] Preserve attribution in Workspace, Reader, public share, registry bundle, and exported metadata.
- [ ] Add shared universe opt-in metadata:
  - lore summary
  - world constraints
  - allowed contribution mode
- [ ] Add plagiarism/copyright report metadata hooks without building a heavy moderation system.
- [ ] Reuse existing assets by reference where possible. Do not duplicate large asset payloads.
- [ ] Add tests for permission enforcement, lineage preservation, and fork creation.

**Code review focus:**

- Remix must not become content theft.
- Attribution must be visible and stored in every public/export path.
- Forking must import into Workspace cleanly without mutating the source book.

**Release gate:** version `0.14.0`.

## Final Global Code Review

After v0.14 production is verified:

- [ ] Run full verification:
  - [ ] `npm run lint`
  - [ ] `npm run test`
  - [ ] `npm run build`
  - [ ] `npm run e2e`
  - [ ] `npm run cf:pages:bundle`
  - [ ] `git diff --check`
- [ ] Browser review all main flows:
  - [ ] Home
  - [ ] Explore
  - [ ] Reader
  - [ ] Workspace
  - [ ] Library
  - [ ] Share page
  - [ ] GooseHub
  - [ ] Discover
  - [ ] Settings
- [ ] Review architecture boundaries:
  - [ ] pages only orchestrate UI/data loading
  - [ ] business logic stays in services/stores
  - [ ] storage helpers do not leak into UI components
  - [ ] no duplicated registry/share/remix metadata models
- [ ] Review privacy boundaries:
  - [ ] no API keys in sync/share/registry/bundles
  - [ ] no private drafts in public records
  - [ ] no Writer Memory in public registry
- [ ] Review design consistency:
  - [ ] public/non-reader surfaces follow warm collectible brand
  - [ ] Reader/public reading surfaces stay quiet and immersive
  - [ ] typography policy is intact
  - [ ] no random asset directories
- [ ] Review release hygiene:
  - [ ] no tmp files
  - [ ] no dead files
  - [ ] no test artifacts
  - [ ] package version matches latest release
  - [ ] changelog covers every version
- [ ] Verify live production one last time with Cloudflare deployment list and browser smoke tests.

## Known Risks And Decisions

- Public share currently uses local file storage in `src/lib/server/shareStore.ts`; that is not durable enough for Cloudflare production and must be replaced or adapted in v0.11.
- v0.10-v0.14 are large platform shifts. The shortest viable path is to define stable metadata models first, then reuse them across share, registry, discovery, and remix.
- Heavy social features are explicitly out of direction. Discovery should be shelves/collections, not a feed.
- Publishing and remix features must keep BYOK and private writing data isolated from public metadata.
- Any new dependency must be justified at the version boundary before installation.

## Execution Recommendation

Use subagent-driven execution after this plan is approved:

- Worker 1: v0.10 workspace/data model and Reader stability.
- Worker 2: v0.11 public publishing/share storage and public reader.
- Worker 3: v0.12 registry/bundle model.
- Worker 4: v0.13 discovery/ranking/editorial.
- Worker 5: v0.14 remix/lineage.

The main agent remains responsible for version gates, review, integration, deployment verification, and deciding whether later workers need to wait for earlier model changes. Do not merge or deploy versions out of order.
