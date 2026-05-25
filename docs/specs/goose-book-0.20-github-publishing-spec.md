# Goose Book 0.20 Spec — User-Owned GitHub Publishing

> Version: 0.20  
> Theme: GooseHub Public Publishing MVP via user-owned GitHub repositories  
> Status: Draft for Codex implementation  
> Core Principle: Goose Book should not host full book content. Users own their published books through their own GitHub repositories.

---

## 1. Background

Goose Book currently behaves as a local-first writing and reading product. Generated stories and workspace projects are primarily stored in browser storage, with optional cloud sync for user-owned private snapshots. The existing type system already includes public publishing concepts such as `BookVisibility`, `PublicShareRecord`, `GooseHubRegistryEntry`, `GooseHubDiscovery`, and ranking-related stats.

The missing capability is a real public publishing path.

For 0.20, implement **Scheme B**:

- Users bind their GitHub account in the account/profile page.
- Published books are stored in repositories owned by the user.
- Goose Book only helps package, publish, validate, and display the book.
- Supabase should not store full book content.
- GooseHub can later index public metadata, but the book source of truth remains the user's GitHub repository.

---

## 2. Goals

### 2.1 Product Goals

1. Allow a user to publish a Goose Book story or workspace book to their own GitHub account.
2. Reduce the publishing process to the lowest possible friction:
   - Bind GitHub once.
   - Click Publish.
   - Goose Book prepares metadata and files.
   - Goose Book can create the repository automatically when permissions allow.
   - User receives clear links and next-step guidance.
3. Keep server cost close to zero:
   - Book body is stored in GitHub.
   - Goose Book only stores lightweight registry metadata if needed.
4. Make published books portable:
   - The user can clone, edit, archive, or delete the repository independently.
5. Make public publishing feel safe:
   - Show exactly what will become public.
   - Support `private`, `unlisted`, and `public` visibility at product level.
   - Avoid accidentally uploading private workspace notes, memory, review reports, API settings, or drafts not selected for publication.

### 2.2 Engineering Goals

1. Add a GitHub connection model to the account page.
2. Add a publishing wizard with preflight checks.
3. Add GitHub repository creation and file upload service.
4. Add a stable public book package format.
5. Add fallback manual publishing flow when automatic GitHub publishing is unavailable.
6. Add registry-ready metadata without requiring full GooseHub indexing in the first pass.

---

## 3. Non-Goals

The following are intentionally out of scope for 0.20:

1. Full GooseHub ranking system.
2. Centralized book storage in Supabase.
3. Full moderation pipeline.
4. Paid publishing plans.
5. Collaborative editing in GitHub.
6. GitHub Pages automatic deployment as a hard requirement.
7. Publishing private manuscripts or workspace memory automatically.
8. Server-side full-text search across book bodies.

---

## 4. Recommended Architecture

### 4.1 Preferred Auth Model

Use **GitHub App** if possible.

Reason:

- More fine-grained permissions.
- Better user trust than broad OAuth scopes.
- Can request only repository administration/content permissions needed for publishing.
- Can operate on selected repositories if user installs the app with limited repository access.

Fallback: OAuth App with minimal scopes.

Important permission notes:

- GitHub supports creating a repository for the authenticated user.
- Creating a public repository through OAuth classic requires `public_repo` or `repo`.
- Creating/updating repository files requires content write permission; with OAuth classic, `repo` may be required for the contents endpoint.
- For better permission hygiene, prefer GitHub App user access tokens or installation tokens over broad OAuth tokens.

### 4.2 Data Ownership Model

Published book content lives in:

```txt
github.com/{githubUser}/{bookRepo}
```

Goose Book stores only local publishing records and optional lightweight public registry metadata.

### 4.3 Suggested Repository Strategy

Default repository naming:

```txt
goose-book-{slug}
```

Examples:

```txt
goose-book-the-little-history-of-tea
goose-book-london-in-rain
goose-book-1984-reading-notes
```

If name conflict occurs:

```txt
goose-book-{slug}-{shortId}
```

The publishing wizard should show the repository name and allow user editing before creation.

---

## 5. User Experience

## 5.1 Account Page — GitHub Binding

Add a new card in Account / Profile page:

### Card Title

```txt
GitHub Publishing
```

### States

#### Not Connected

Show:

- GitHub icon
- Short explanation:
  - “Connect GitHub to publish books into repositories you own.”
- Primary button:
  - “Connect GitHub”
- Secondary helper text:
  - “Goose Book will only use this connection for publishing books.”

#### Connected

Show:

- GitHub username
- Avatar
- Connection status
- Permission status:
  - Ready
  - Missing repository creation permission
  - Missing content write permission
- Actions:
  - “Manage connection”
  - “Disconnect”
  - “Test publishing permission”

#### Error / Expired

Show:

- “GitHub connection needs refresh.”
- Button:
  - “Reconnect GitHub”

### Required Stored Fields

```ts
interface GitHubConnection {
  provider: "github";
  githubUserId: string;
  login: string;
  avatarUrl?: string;
  htmlUrl: string;
  connectedAt: string;
  updatedAt: string;
  permissionMode: "github-app" | "oauth";
  grantedScopes?: string[];
  installationId?: number;
  selectedRepositoryIds?: number[];
  status: "ready" | "missing-permission" | "expired" | "error";
}
```

Do not store raw access tokens in localStorage. Use server-side session/token exchange where possible. If the app remains mostly static, prefer Supabase Auth provider integration or a minimal serverless API route with encrypted token storage.

---

## 5.2 Publish Entry Points

Add publishing entry points in:

1. Reader detail page
2. Story detail actions
3. Goose Workspace publish step
4. Export panel

Button label:

```txt
Publish to GitHub
```

If user has not connected GitHub:

```txt
Connect GitHub to Publish
```

---

## 5.3 Publishing Wizard

Use a multi-step modal or dedicated page.

### Step 1 — Choose What to Publish

Show selected book details:

- Title
- Subtitle
- Cover
- Language
- Genre
- Estimated reading time
- Source:
  - Generated story
  - Workspace book
  - Imported content
- Chapters count

User can choose:

- Current story layer only
- Full story
- Workspace final manuscript
- Include source references
- Include remix attribution
- Include license

Default:

- Publish final readable manuscript only.
- Exclude private workspace memory.
- Exclude review reports.
- Exclude API settings.
- Exclude unpublished notes.

### Step 2 — Visibility

Options:

```txt
Public
Unlisted
Private Repository
```

Product meaning:

- `public`: repository is public and may be indexed by GooseHub later.
- `unlisted`: repository can be public, but GooseHub does not list it by default. It is accessible by direct link.
- `private`: GitHub repository is private. GooseHub cannot display it publicly.

Important UX copy:

```txt
Public GitHub repositories can be viewed by anyone. Do not publish private notes, sensitive data, or copyrighted material you do not have rights to share.
```

### Step 3 — Repository Setup

Default mode:

```txt
Create a new GitHub repository automatically
```

Fields:

- Owner: selected GitHub account / organization if supported
- Repository name
- Description
- License
- README preview
- Repository visibility
- Initialize with Goose Book package

Advanced options:

- Use existing repository
- Publish into `/books/{shareId}/`
- Update existing publication

### Step 4 — Review Public Package

Show file tree preview:

```txt
README.md
goose-book.json
metadata.json
book.md
book.html
cover.svg
chapters/
  001-introduction.md
  002-...
assets/
  cover.svg
```

Show a warning if:

- No license selected
- The repository will be public
- The book has source references
- The content contains likely private markers:
  - API key-like strings
  - email addresses
  - phone numbers
  - “private”, “draft”, “do not publish”
  - workspace memory fields

### Step 5 — Publish

Progress states:

1. Preparing book package
2. Creating repository
3. Uploading files
4. Verifying repository
5. Saving local publishing record
6. Done

Success state:

- Open GitHub repository
- Copy public read link
- Copy source link
- Open local Goose Book public preview
- Optional: submit to GooseHub index later

---

## 6. Automatic Repository Creation Feasibility

Automatic creation is feasible when the user grants the correct GitHub permission.

Implementation behavior:

1. Check GitHub connection.
2. Check whether the token/app installation can create repositories.
3. If allowed:
   - Call GitHub create repository endpoint.
   - Create files sequentially.
4. If not allowed:
   - Fall back to “Use existing repository” or “Download publishing package”.

The product should never block publishing entirely just because automatic repo creation fails.

Fallback options:

### Fallback A — Publish to Existing Repository

User selects or enters:

```txt
owner/repo
branch
target directory
```

Then Goose Book uploads files there.

### Fallback B — Download Package

Generate `.zip` locally:

```txt
goose-book-{slug}.zip
```

Then show instructions:

1. Create a GitHub repository.
2. Upload the generated files.
3. Paste repository URL back into Goose Book.
4. Goose Book validates and records the publication.

This keeps the feature usable even without GitHub write permissions.

---

## 7. Published Book Package Format

### 7.1 Required Files

```txt
README.md
goose-book.json
metadata.json
book.md
cover.svg
```

### 7.2 Optional Files

```txt
book.html
chapters/*.md
assets/*
LICENSE
CITATION.cff
```

### 7.3 `goose-book.json`

```json
{
  "schemaVersion": "goose-book-publication-v1",
  "shareId": "gbk_...",
  "title": "...",
  "subtitle": "...",
  "summary": "...",
  "language": "en",
  "genre": "novel",
  "visibility": "public",
  "readingTime": 12,
  "publishedAt": "2026-05-25T00:00:00.000Z",
  "updatedAt": "2026-05-25T00:00:00.000Z",
  "source": {
    "type": "goose-book",
    "appVersion": "0.20.0"
  },
  "author": {
    "displayName": "...",
    "githubLogin": "...",
    "githubUrl": "https://github.com/..."
  },
  "cover": {
    "path": "cover.svg",
    "algorithm": "procedural-v1"
  },
  "files": {
    "markdown": "book.md",
    "html": "book.html",
    "chaptersDir": "chapters"
  },
  "remix": {
    "permission": "no-remix",
    "attribution": null
  }
}
```

### 7.4 `metadata.json`

This should be lightweight and index-friendly:

```json
{
  "shareId": "gbk_...",
  "title": "...",
  "description": "...",
  "tags": ["essay", "history"],
  "genres": ["essay"],
  "language": "en",
  "readingTime": 12,
  "coverUrl": "https://raw.githubusercontent.com/...",
  "bundleUrl": "https://github.com/{owner}/{repo}",
  "rawManifestUrl": "https://raw.githubusercontent.com/{owner}/{repo}/main/goose-book.json",
  "publishedAt": "...",
  "updatedAt": "..."
}
```

### 7.5 `README.md`

README should be human-friendly:

```md
# Book Title

Subtitle or short description.

Published with Goose Book.

## Read

- Markdown: ./book.md
- Manifest: ./goose-book.json

## License

...
```

---

## 8. Local Data Model Additions

Add a publication record to local storage / IndexedDB:

```ts
interface GitHubPublicationRecord {
  id: string;
  localStoryId?: string;
  localBookProjectId?: string;
  shareId: string;
  title: string;
  visibility: BookVisibility;
  githubOwner: string;
  githubRepo: string;
  githubBranch: string;
  repoUrl: string;
  rawManifestUrl: string;
  rawBookUrl: string;
  commitSha?: string;
  publishedAt: string;
  updatedAt: string;
  status: "published" | "draft" | "failed" | "revoked";
  lastError?: string;
}
```

Add storage functions:

```ts
getPublications()
savePublicationRecord(record)
deletePublicationRecord(id)
getPublicationByStoryId(storyId)
getPublicationByShareId(shareId)
```

---

## 9. Services to Add

### 9.1 `src/lib/services/githubConnection.ts`

Responsibilities:

- Start GitHub connection flow.
- Read current GitHub connection.
- Disconnect GitHub.
- Validate permissions.
- Refresh status.

### 9.2 `src/lib/services/githubPublishing.ts`

Responsibilities:

- Create repository.
- Check repository existence.
- Create or update files.
- Commit book package.
- Validate raw manifest URL.
- Return publication result.

Suggested API:

```ts
interface PublishToGitHubInput {
  story?: Story;
  bookProject?: BookProject;
  visibility: BookVisibility;
  repoName: string;
  repoDescription: string;
  owner?: string;
  branch?: string;
  useExistingRepo?: boolean;
  targetDirectory?: string;
  license?: "none" | "cc-by-4.0" | "cc-by-nc-4.0" | "mit";
}

interface PublishToGitHubResult {
  shareId: string;
  repoUrl: string;
  rawManifestUrl: string;
  rawBookUrl: string;
  commitSha?: string;
  publishedAt: string;
}
```

### 9.3 `src/lib/services/publicationPackage.ts`

Responsibilities:

- Convert Story / BookProject into public package.
- Strip private fields.
- Generate README.
- Generate metadata.
- Generate manifest.
- Generate chapter markdown.
- Generate cover SVG.
- Generate zip fallback.

### 9.4 `src/lib/services/publicationSafety.ts`

Responsibilities:

- Detect sensitive strings.
- Detect empty fields.
- Validate license.
- Validate public/private mismatch.
- Warn before publishing.

---

## 10. GitHub API Flow

### 10.1 Create Repository

Request:

```txt
POST /user/repos
```

Body:

```json
{
  "name": "goose-book-my-book",
  "description": "Published with Goose Book",
  "private": false,
  "auto_init": true,
  "has_issues": true,
  "has_projects": false,
  "has_wiki": false
}
```

### 10.2 Upload Files

Use repository contents API.

Request shape:

```txt
PUT /repos/{owner}/{repo}/contents/{path}
```

Body:

```json
{
  "message": "Publish Goose Book: Book Title",
  "content": "base64-content",
  "branch": "main"
}
```

Upload files serially, not in parallel, to avoid content API conflicts.

### 10.3 Update Existing Publication

If updating an existing file, fetch its current `sha` first and pass `sha` to the update request.

---

## 11. GooseHub Indexing in 0.20

For 0.20, keep indexing optional.

### MVP Behavior

After successful GitHub publish:

- Save local `GitHubPublicationRecord`.
- Show “Submit to GooseHub” as optional coming-soon or beta action.
- Do not require Supabase registry for publishing success.

### Optional Lightweight Registry

If already available, add table:

```sql
create table public.goosehub_registry (
  id text primary key,
  share_id text not null unique,
  title text not null,
  description text,
  author_github_login text,
  author_display_name text,
  repo_url text not null,
  raw_manifest_url text not null,
  cover_url text,
  tags text[] default '{}',
  genres text[] default '{}',
  language text,
  visibility text not null,
  reading_time integer,
  published_at timestamptz not null,
  updated_at timestamptz not null,
  created_at timestamptz default now()
);
```

Important:

- Only public/unlisted metadata goes into this table.
- No book body.
- No private workspace data.
- If Supabase write fails, GitHub publishing still counts as successful.

---

## 12. Security and Privacy

### 12.1 Never Publish These Fields

From `BookProject`:

- `writerMemory`
- `reviewReports`
- internal workflow suggestions
- private notes
- unpublished references unless user opts in
- API profiles
- local sync snapshots
- token usage records

### 12.2 Token Handling

Do not store GitHub access tokens in localStorage.

Preferred:

- Use GitHub App installation token via server route.
- Store only connection metadata client-side.
- Keep tokens short-lived.

If OAuth must be used:

- Store encrypted token server-side.
- Scope narrowly.
- Show clear permission rationale.

### 12.3 User Consent

Before final publish, show:

```txt
This will create or update a GitHub repository under your account. If the repository is public, anyone can read its contents.
```

Require explicit checkbox:

```txt
I understand this publication may be publicly visible on GitHub.
```

---

## 13. UI Copy

### Publish Wizard Intro

```txt
Publish this book to a GitHub repository you own. Goose Book will package the book, create a clean repository, and keep the public source under your control.
```

### GitHub Not Connected

```txt
Connect GitHub to publish books into repositories you own.
```

### Repository Creation Helper

```txt
Goose Book can create a new repository for this book automatically. You can rename it before publishing.
```

### Public Warning

```txt
Public repositories can be viewed by anyone. Review the package before publishing.
```

### Success

```txt
Your book is published on GitHub.
```

Actions:

```txt
Open Repository
Copy Book Link
Copy Manifest Link
View Local Preview
```

### Manual Fallback

```txt
Automatic publishing is not available with the current GitHub permission. You can still download the package and upload it to a repository manually.
```

---

## 14. Acceptance Criteria

### Account Binding

- User can connect GitHub from account page.
- User can see GitHub username and permission status.
- User can disconnect GitHub.
- Expired or insufficient permissions are clearly shown.

### Publishing Wizard

- User can launch publishing from a story or workspace book.
- Wizard previews exactly what will be published.
- User can choose repository name and visibility.
- User sees public visibility warning.
- User must confirm before public publishing.

### GitHub Publishing

- App can create a new repository when permission allows.
- App can upload required files.
- App handles repo name conflict.
- App handles permission failure gracefully.
- App provides manual ZIP fallback.
- App saves a local publication record.

### Package Integrity

- `goose-book.json` is generated.
- `metadata.json` is generated.
- `book.md` is generated.
- `README.md` is generated.
- `cover.svg` is generated when cover data exists.
- Private workspace fields are excluded.

### Cost Control

- Supabase does not store full book content.
- Publishing succeeds even if optional GooseHub registry write fails.
- Book content source of truth is GitHub.

---

## 15. Suggested Implementation Plan

### Phase 1 — Types and Storage

1. Add `GitHubConnection`.
2. Add `GitHubPublicationRecord`.
3. Add IndexedDB stores:
   - `githubConnections`
   - `publications`
4. Add storage helpers.

### Phase 2 — Account Page

1. Add GitHub Publishing card.
2. Add connect/disconnect buttons.
3. Add permission status display.

### Phase 3 — Package Builder

1. Build `publicationPackage.ts`.
2. Convert `Story` to public package.
3. Convert `BookProject` to public package.
4. Add safety sanitizer.
5. Add zip fallback.

### Phase 4 — GitHub Publishing Service

1. Add repository create function.
2. Add file upload function.
3. Add update existing repo function.
4. Add raw URL builder.
5. Add validation step.

### Phase 5 — Publishing Wizard

1. Add entry points.
2. Add steps.
3. Add progress states.
4. Add success panel.
5. Add manual fallback.

### Phase 6 — Optional Registry

1. Add Supabase registry table.
2. Write metadata only.
3. Add failure-tolerant registry write.

---

## 16. Open Questions

1. Should 0.20 use GitHub App only, or support OAuth as a faster temporary implementation?
2. Should Goose Book create one repository per book, or one `goose-books` repository per user with each book in a folder?
3. Should `unlisted` use a public GitHub repository but skip GooseHub indexing?
4. Should the default license be “All rights reserved” or should user be required to choose?
5. Should publishing update the same repository on republish, or create a new version tag/release?

---

## 17. Product Decision Recommendations

### 17.1 Repository Model

For 0.20, use **one repository per book**.

Reason:

- Easier for users to understand.
- Cleaner ownership.
- Easier deletion.
- Better GitHub sharing preview.
- Lower risk of corrupting a multi-book repo.

Later, add advanced mode:

```txt
Publish all books into one personal goose-books repository
```

### 17.2 Default Visibility

Default to:

```txt
Public
```

But require confirmation.

For users who are cautious, offer:

```txt
Private Repository
```

Note: private repositories cannot function as public GooseHub entries.

### 17.3 Default License

Default to:

```txt
All rights reserved
```

Offer optional open licenses:

- CC BY 4.0
- CC BY-NC 4.0
- CC0
- MIT for code-like/template content

### 17.4 GitHub Auth

Recommended:

```txt
GitHub App first, OAuth fallback only if GitHub App integration is too heavy for this release.
```

---

## 18. Codex Implementation Prompt

Use the following as the implementation instruction:

```txt
Implement Goose Book 0.20 public publishing MVP using user-owned GitHub repositories.

Follow the existing project architecture and avoid rewriting unrelated storage, auth, or workspace code. Add the feature as an incremental patch.

Core requirements:
1. Add GitHub connection state to account/profile page.
2. Let users bind/unbind GitHub and see permission status.
3. Add a publish wizard for Story and BookProject.
4. Package selected content into README.md, goose-book.json, metadata.json, book.md, optional chapters, and cover.svg.
5. Exclude private workspace memory, review reports, API profiles, token usage, sync snapshots, and unpublished notes by default.
6. When permissions allow, create a new GitHub repository under the user's account and upload files serially.
7. If automatic creation/upload fails, offer a ZIP/manual publishing fallback.
8. Save a local GitHubPublicationRecord after success.
9. Do not store full book content in Supabase.
10. Keep optional GooseHub registry metadata lightweight and failure-tolerant.

Before coding:
- Read PRD/spec/design/brand docs if present.
- Inspect existing account page, storage, storyStore, workspace, and publishing-related types.
- Reuse existing BookVisibility, PublicShareRecord, GooseHubRegistryEntry, Story, and BookProject types where possible.
- Preserve current local-first behavior.

Deliver:
- Types
- Storage helpers
- GitHub connection service
- Publication package builder
- GitHub publishing service
- Publish wizard UI
- Account page GitHub card
- Tests for package sanitizer and manifest generation
```
