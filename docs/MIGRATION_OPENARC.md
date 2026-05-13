# OpenArc Migration Plan

## Status

Applied: physical OpenArc migration.

## Workspace

`/Users/janzo/Developer/Goose Book`

## Current Structure

The project is an existing Next.js app with mature repository governance:

- Agent guide: `AGENTS.md`
- Claude-specific guide: `CLAUDE.md`
- Product and technical docs: `docs/PRD.md`, `docs/SPEC.md`,
  `docs/ARCHITECTURE.md`
- Design and brand docs: `docs/DESIGN.md`, `docs/BRAND.md`
- Task pool: `docs/TASKS.md`
- AI changelog: `docs/CHANGELOG_AI.md`
- Versioned specs: `docs/specs/`
- Existing plans: `docs/plans/`
- Source assets: `docs/assets/`
- Runtime assets: `public/brand/`, `public/icons/`, `public/fonts/`

## Existing Governance Files

| File | Status | Notes |
| --- | --- | --- |
| `AGENTS.md` | Keep / patch | Canonical agent guide for Codex and OpenArc work. |
| `CLAUDE.md` | Patch | Keep as a Claude adapter that points back to `AGENTS.md`. |
| `docs/PROJECT_BRIEF.md` | Created | Short entry point for OpenArc-style repository orientation. |
| `docs/PRD.md` | Keep | Product source of truth. |
| `docs/SPEC.md` | Keep | Technical behavior and data-contract source of truth. |
| `docs/ARCHITECTURE.md` | Keep | Architecture source of truth. |
| `docs/CODE_STYLE.md` | Keep | Implementation style source of truth. |
| `docs/DESIGN.md` | Keep | UI and interaction source of truth. |
| `docs/BRAND.md` | Keep | Brand source of truth. |
| `docs/TASKS.md` | Keep | Active task pool. |
| `docs/CHANGELOG_AI.md` | Keep | Recent AI-assisted change memory. |

## Target Structure

OpenArc target structure is represented without moving historical files:

```txt
AGENTS.md
docs/
  PROJECT_BRIEF.md
  PRD.md
  SPEC.md
  ARCHITECTURE.md
  CODE_STYLE.md
  DESIGN.md
  BRAND.md
  TASKS.md
  CHANGELOG_AI.md
  specs/
  plans/
  tasks/
  archive/
  assets/
    brand/
    icons/
    illustrations/
    screenshots/
    references/
```

## File Mapping

| Existing | OpenArc Target | Action | Notes |
| --- | --- | --- | --- |
| Former versioned spec directory | `docs/specs/` | Move | Versioned specs were physically moved and references were updated. |
| Former Superpowers plan directory | `docs/plans/` | Move | Existing plans were physically moved and references were updated. |
| `docs/TASKS.md` | `docs/tasks/` | Index | `docs/tasks/README.md` points to the active task pool. |
| `docs/CHANGELOG_AI.md` | `docs/archive/` | Create archive index | No old entries moved in this pass. |
| Former mixed-case asset directory | `docs/assets/` | Move | Asset directory was lowercased and references were updated. |
| Former root logo source | `docs/assets/brand/Logo.png` | Move | Source logo was moved into brand assets. |
| Former root app icon source | `docs/assets/icons/App Icon.png` | Move | Source app icon was moved into icon assets. |
| Former root favicon source | `docs/assets/icons/favicon.png` | Move | Source favicon was moved into icon assets. |
| Former mixed-case illustration directory | `docs/assets/illustrations/` | Move | Illustration directory was lowercased and references were updated. |
| Former root PRD file | `docs/archive/legacy/goose-book-prd.md` | Archive | Legacy root PRD was archived; `docs/PRD.md` remains canonical. |
| Former root SPEC file | `docs/archive/legacy/goose-book-spec.md` | Archive | Legacy root SPEC was archived; `docs/SPEC.md` remains canonical. |

## Conflicts

No unresolved structural conflicts remain for the migrated paths.

Known intentional choices:

1. `docs/CHANGELOG_AI.md` stays as the AI-assisted change log; no root
   `CHANGELOG.md` was created.
2. `README.md`, `SECURITY.md`, and existing project docs stay as the public
   contribution and governance framework; no `CONTRIBUTING.md` was created.
3. `docs/PRD.md` and `docs/SPEC.md` remain canonical. The longer legacy root
   files are preserved under `docs/archive/legacy/` for historical reference.

## User Confirmations Required

None for the current physical migration.

Future confirmation is still required before deleting archived legacy files or
changing the public contribution/release framework.

## Migration Steps

1. Run OpenArc scan.
2. Read repository source-of-truth docs.
3. Create `docs/PROJECT_BRIEF.md`.
4. Physically move specs, plans, assets, and legacy root docs.
5. Add indexes for specs, plans, tasks, archive, and assets.
6. Rewrite repository references to migrated paths.
7. Patch agent guides so `AGENTS.md` remains canonical and `CLAUDE.md` does not
   drift.
8. Record the change in `docs/CHANGELOG_AI.md`.
9. Validate with OpenArc scan, markdown search, `git diff --check`, and tests
   where practical.

## Validation

Use:

```bash
python3 /Users/janzo/.codex/plugins/cache/openarc-local/openarc/0.1.2/scripts/openarc.py scan .
git diff --check
npm run lint
npm run test
```

## Rollback

Rollback should restore moved paths and reverse the path rewrites in one
commit. Do not partially roll back only references or only files.

## Final Report

See the final assistant summary for the exact files changed and verification
results.
