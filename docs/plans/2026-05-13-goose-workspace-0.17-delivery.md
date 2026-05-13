# Goose Workspace 0.17 Delivery Plan

**Goal:** Implement the 0.17 Goose Workspace Publishing Pipeline as an
incremental upgrade to the existing Workspace, without replacing the current
BookProject, Reader, storage, or publishing architecture.

**Scope:**

- Extend existing `BookProject` data with project status, audience, writing
  goal, style guide, references, review reports, and publishing preparation
  metadata.
- Keep review reports embedded in `BookProject` to avoid a new IndexedDB
  migration.
- Add Quality Passes for structure, continuity, style, fact, and publishing
  readiness.
- Add Publishing Preparation metadata and Workspace export from the top
  Workspace toolbar.
- Keep human approval required: quality passes produce reports, not automatic
  manuscript rewrites.

**Non-goals for this delivery:**

- Autonomous agents operating independently.
- New database tables for book chapters or review reports.
- Multiplayer collaboration, marketplace, or public social publishing.
- Full paragraph-selection rewrite tooling.
- New third-party dependencies.

**Implementation Notes:**

- Reuse the existing `BookProject` object store and `saveBookProjectAction`.
- Reuse `ExportService` by converting Workspace projects to the existing Story
  export shape.
- Keep private Workspace memory, references, and review reports out of public
  publishing output.
- Preserve old Workspace drafts through `normalizeBookProject`.

**Verification Plan:**

- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run e2e`
- `npm run cf:pages:bundle`
- `git diff --check`
