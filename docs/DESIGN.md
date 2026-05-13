# Goose Book Design System

This document is the single source of truth for Goose Book UI work.

Every UI-related change must read this file before editing screens, components,
styles, icons, motion, layout, responsive behavior, or generated visual assets.

This file defines:

- Design language
- Layout rules
- Component rules
- Interaction rules
- Responsive rules
- UI reuse rules

Do not replace this system with another product's visual language. External
design documents may be used for structure and rigor, but Goose Book must keep
its own warm, rounded, collectible reading identity.

---

## 1. Design Direction

Goose Book is a warm, collectible, game-inspired reading and publishing space.

It is not a traditional SaaS app, enterprise dashboard, AI playground, or chat
window. The UI should feel closer to:

- Steam Indie
- Party Animals
- Nintendo-like UI
- Game-inspired reading community
- Independent book brand
- Digital bookshelf world

Core keywords:

- Playful
- Rounded
- Editorial
- Sticker-like
- Soft
- Warm
- Friendly
- Collectible
- Toy-like
- Game-inspired

The product direction is:

> Turn curiosity into books.

The interface should make reading, collecting, writing, and publishing feel
light, tactile, and inviting.

---

## 2. Design Principles

### 2.1 Warm Before Efficient

Goose Book is not productivity-first. It should feel like a calm digital
bookshelf, not a task manager.

Allowed:

- Soft surfaces
- Rounded cards
- Warm paper backgrounds
- Book and shelf metaphors
- Lightweight game-like feedback

Avoid:

- Cold dashboard grids
- Enterprise control panels
- Data-table-first layouts
- Aggressive productivity language

### 2.2 Collectible, Not Decorative

Cards, covers, shelves, badges, and icons should make stories feel like objects
users want to keep.

Decoration is only useful when it strengthens:

- Story ownership
- Collection feeling
- Reading progress
- Worldbuilding
- Publishing identity

### 2.3 Reader Is Quiet

Reader is a separate visual mode.

When the user enters Reader:

- Reduce toy-like decoration
- Reduce saturated color
- Reduce shadow weight
- Increase whitespace
- Prioritize text rhythm and legibility

Reader should feel closer to Kindle, Apple Books, or Readwise Reader than to
the home or library surfaces.

### 2.4 Workspace Is A Writing Studio

Goose Workspace is not chat UI.

It is a book-level writing space for:

- Chapters
- Story Bible
- Writer Memory
- AI writing controls
- Drafting and revision

AI controls may be visible, but the center of gravity must remain the book.

### 2.5 Reuse Before Invention

UI changes should strengthen the existing system instead of adding parallel
patterns. If a component or class already expresses the pattern, use it.

---

## 3. Color System

### 3.1 Core Tokens

| Token | Value | Usage |
| --- | --- | --- |
| `--color-paper` | `#F6F1EE` | App canvas, warm page background |
| `--color-paper-soft` | `#FBF8F4` | Softer nested surfaces |
| `--color-paper-warm` | `#FFF5D6` | Selected state, warm highlight |
| `--color-goose-500` | `#FBB929` | Primary actions, active state, brand accent |
| `--color-goose-600` | `#E89B00` | Hover state, strong accent text |
| `--color-ink` | `#2F2B28` | Primary text |
| `--color-muted` | `#7D746D` | Secondary text, metadata |
| `--color-line` | `#E8DED8` | Borders and dividers |

Tailwind aliases:

- `goose-*` for brand accent scale
- `warm-*` for paper surfaces
- `font-sans` for UI
- `font-serif` for reading content only

### 3.2 Rules

1. Use semantic tokens or existing Tailwind theme colors before raw hex values.
2. New raw hex values require a clear reason and should usually become a token.
3. Primary CTAs use Goose yellow; do not introduce competing accent colors.
4. Warm paper backgrounds are preferred over pure gray UI backgrounds.
5. Dark mode must preserve contrast and reduce shadow intensity.
6. Reader may use more neutral text and paper tones, but should still feel like
   Goose Book.

### 3.3 Forbidden Color Patterns

- Purple/blue AI neon gradients
- Corporate blue primary buttons
- Pure black as a default canvas
- Large areas of saturated yellow
- Random per-page accent palettes outside story covers

---

## 4. Typography

### 4.1 Site UI Font

The canonical Goose Book UI font is:

- `JiangChengYuanTi`

The CSS font stack includes fallbacks only for load failure, unsupported
characters, or platforms where the webfont is unavailable:

```css
"JiangChengYuanTi", "PingFang SC", "Hiragino Sans GB", ui-sans-serif,
system-ui, sans-serif
```

This does not mean Goose Book has multiple default UI fonts. `JiangChengYuanTi`
is the intended UI typeface; the rest are technical fallback fonts.

Use for:

- Navigation
- Buttons
- Card titles
- Menus
- UI labels
- Section headings
- Workspace controls

### 4.2 Brand Typography

Current product UI and in-app brand text should use `JiangChengYuanTi`.

Do not introduce a separate Chinese display/brand font unless there is a real
asset or implementation requirement. If a future campaign, logo asset, or key
visual needs a dedicated display font, document the concrete file, loading
method, and allowed surfaces here before use.

### 4.3 Reader Typography

Reader uses a dedicated multilingual serif stack for immersive reading:

```css
"Noto Serif", "Noto Serif CJK SC", "Noto Serif CJK TC",
"Noto Serif CJK JP", "Noto Serif CJK KR", ui-serif, serif
```

Reader fallback may include system serif fonts when required for platform
coverage. Serif is a Reader/content rule, not a general UI rule.

Reader principles:

- High readability
- Stable line length
- Calm paragraph rhythm
- Minimal UI interference

### 4.4 Type Rules

1. UI text uses `font-sans`; Reader prose uses Reader serif.
2. Body text should avoid overly tight leading.
3. Section labels may use uppercase with wide tracking, but only for small
   metadata labels.
4. Do not use oversized hero-scale type inside cards, sidebars, sheets, or
   dense tool panels.
5. Avoid negative letter spacing.
6. Keep text inside buttons and cards from wrapping awkwardly on mobile.

---

## 5. Icon And Asset System

### 5.1 System Icons

Use Phosphor Icons for formal UI:

```ts
import { IconName } from "@phosphor-icons/react";
```

Rules:

1. Use Phosphor Icons for navigation, buttons, toolbar actions, settings, and
   formal UI controls.
2. Icon-only buttons need an accessible label.
3. Standard sizes: `16`, `18`, `20`, `24`.
4. Decorative icons should use `aria-hidden="true"`.
5. Formal UI must not use emoji as icons.

### 5.2 Sticker Icons And Brand Assets

Home, story covers, and content discovery surfaces may use custom SVG sticker
icons when they support the collectible story-object feeling.

Sticker direction:

- Rounded
- Slightly dimensional
- Toy-like
- Plastic or paper-sticker feeling
- Collectible

Use existing assets in `docs/assets/` and `public/brand/` before creating new
asset folders. Do not create parallel random asset directories.

---

## 6. UI Architecture

### 6.1 Page Structure

Pages should follow this hierarchy:

1. Page shell
2. Primary page header or hero
3. Main user task
4. Supporting sections
5. Secondary navigation or metadata

Avoid turning every section into a floating card. Use cards for real objects,
tools, dialogs, repeated items, or framed work areas.

### 6.2 Layout Rules

1. Use constrained containers for normal pages.
2. Use wider containers for Workspace and data-heavy creation surfaces.
3. Use CSS Grid for multi-column page structure.
4. Use Flexbox for local alignment inside components.
5. Avoid absolute positioning for layout unless it is decorative and isolated.
6. Use `min-h-[100dvh]` or content-aware min heights where viewport height
   matters.

Container guidance:

| Surface | Width Rule |
| --- | --- |
| Normal pages | `max-w-[1440px]` or narrower |
| Reader prose | Prefer narrow readable measure |
| Public reader | Content column plus optional side rail |
| Workspace | `max-w-[1680px]`, responsive multi-column |
| Dialogs | `max-w-md` to `max-w-2xl` depending on task |

### 6.3 Navigation Rules

Navigation is product orientation, not a marketing header.

Rules:

1. Keep top navigation compact and scannable.
2. Use icon + label on tablet/desktop.
3. Mobile may hide labels if icon meaning remains clear.
4. Active states use white surface, warm accent, and soft shadow.
5. Navigation labels should preserve product metaphors such as Shelves,
   Stories, GooseHub, Reader, and Workspace.

### 6.4 Section Rules

Section headings should be short. Supporting copy should clarify the user value,
not explain the UI.

Preferred section pattern:

- Small warm eyebrow
- Direct heading
- One concise helper line if needed
- Content grid or action surface

### 6.5 Content Density Rules

| Area | Density |
| --- | --- |
| Home | Medium, warm, discovery-first |
| Library / Shelves | Medium-high, object scanning |
| Explore | Medium, guided creation |
| Workspace | High, but structured |
| Reader | Low, text-first |
| Settings | Medium-high, grouped controls |
| Public share | Medium, publication-like |

Do not apply homepage card density to Reader. Do not apply Reader minimalism to
Workspace controls.

---

## 7. Component System

### 7.1 Foundation Components

Existing foundation classes live in `src/app/globals.css`:

- `gb-surface`
- `gb-surface-soft`
- `gb-reader-surface`
- `gb-button-primary`
- `gb-button-secondary`
- `gb-button-danger`
- `gb-input`
- `gb-chip`
- `gb-metric-card`
- `gb-focus-ring`

Use these before recreating equivalent Tailwind class bundles.

### 7.2 Business Components

Business components represent Goose Book product concepts:

- `StoryBookCard`
- `StoryCover`
- `StoryCoverIconPicker`
- `ShelfCard`
- `ShelfView`
- `DailyDrift`
- `CloudSyncPanel`
- `PublishDialog`
- `RemixDialog`
- `LineagePanel`

Rules:

1. Keep story and shelf metaphors visible.
2. Use variants instead of copying component files.
3. Keep persistence and service logic outside pure UI components.
4. Preserve bilingual behavior through i18n or explicit language props.

### 7.3 Workspace Components

Workspace components include:

- `WorkspaceShell`
- `ChapterListPanel`
- `WritingCanvas`
- `AgentControlPanel`
- `WorkspaceReaderPreview`

Rules:

1. Workspace is a writing studio, not a chat screen.
2. Left column owns structure and navigation.
3. Center column owns writing and reading preview.
4. Right column owns AI controls and generation settings.
5. Dense controls must be grouped, labeled, and visually calm.
6. Story Bible, chapter state, and writing controls should stay close to the
   book project, not global Settings.

### 7.4 Reader Components

Reader components include:

- `ReaderToolbar`
- `ReaderToc`
- `BookmarkPanel`
- `AmbientControls`
- `StreamingMarkdownRenderer`

Rules:

1. Reader controls should be quiet and secondary to text.
2. Use Reader serif for prose and UI sans for controls.
3. Floating controls must not cover reading content.
4. Progress, bookmarks, and table of contents must support long-form reading.
5. Streaming content should preserve paragraph rhythm.

### 7.5 AI Interaction Components

AI interaction surfaces include generation forms, streaming states, Goose
messages, workspace skills, rewrite controls, and import previews.

Rules:

1. AI is a writing assistant, not the page identity.
2. Streaming states should show progress without noisy spinners.
3. Errors should be retry-oriented and close to the failed action.
4. Generated content should not look like system logs.
5. Avoid generic AI copywriting tone.

---

## 8. Component Reuse Rules

Before creating a new UI component:

1. Search `src/components`.
2. Search `src/app/globals.css` for existing `gb-*` classes.
3. Search current pages for the same UI pattern.
4. Prefer extending an existing component if it satisfies at least 70% of the
   need.
5. Prefer props and variants over copying a component file.

Forbidden:

- Copying a component file and renaming it for a small variant
- Rebuilding card, button, input, chip, dialog, or metric patterns from scratch
- Creating duplicate UI patterns on separate pages
- Adding a new component library without approval
- Creating `component-library.md`; component rules belong here

Variant guidance:

- Use `variant` for visual mode.
- Use `size` only when dimensions meaningfully differ.
- Use boolean props only for simple binary behavior.
- Keep component props product-oriented when the component is business-specific.

---

## 9. Styling Rules

### 9.1 Tailwind And Tokens

1. Prefer Tailwind utilities and existing theme tokens.
2. Custom CSS belongs in `src/app/globals.css` under `@layer components` when a
   pattern repeats.
3. Avoid magic numbers unless the value is tied to a stable format such as book
   cover ratio, toolbar height, or Reader measure.
4. Avoid repeated raw class bundles for buttons, surfaces, inputs, and chips.
5. Page-level hardcoded styles are acceptable for one-off composition, but
   repeated patterns should move into `gb-*` classes or components.

### 9.2 Surfaces

Primary app surfaces:

```css
border: 1px solid var(--color-line);
background: white;
border-radius: 1.5rem to 2rem;
box-shadow: var(--shadow-sticker);
```

Reader surfaces:

```css
border: 1px solid var(--color-line);
background: white;
border-radius: 1.5rem;
box-shadow: var(--shadow-reader);
```

### 9.3 Buttons

Use:

- `gb-button-primary`
- `gb-button-secondary`
- `gb-button-danger`

Button rules:

1. Primary actions use Goose yellow.
2. Secondary actions use white or warm paper surface.
3. Destructive actions use red text and clear confirmation.
4. Button height must remain touch-friendly.
5. Icon + text is preferred for explicit commands.
6. Icon-only buttons require `aria-label`.

### 9.4 Formal UI Restrictions

1. Formal UI icons must use Phosphor Icons.
2. Formal UI must not use emoji.
3. Do not use decorative SVG icons as a substitute for common action icons.
4. Do not use corporate SaaS wording such as Dashboard, Workflow, Ticket,
   Enterprise, or Submit unless the context truly requires it.

---

## 10. Interaction Rules

### 10.1 Hover

Hover should feel tactile, not flashy.

Allowed:

- `hover:-translate-y-0.5`
- Warm border shift
- Soft shadow increase
- Mild background warmth

Avoid:

- Large jumps
- Neon glow
- Complex hover-only information
- Hover behavior required for mobile usability

### 10.2 Pressed

Pressed states should return the object toward the surface:

- `active:translate-y-0`
- Reduced shadow if needed
- No dramatic scale animation

### 10.3 Focus

All interactive elements need visible keyboard focus.

Preferred:

- `gb-focus-ring`
- Goose yellow focus ring
- 2px ring with offset

### 10.4 Transition And Animation

Rules:

1. Use motion to explain state changes, not to decorate every surface.
2. Prefer `transform` and `opacity`.
3. Do not animate layout-heavy properties like width, height, top, or left.
4. Respect `prefers-reduced-motion`.
5. Page transitions should be subtle.
6. Reader paragraph animation must not harm readability.

### 10.5 Dialogs, Sheets, And Menus

Rules:

1. Dialogs use fixed overlay, backdrop blur, and warm ink overlay.
2. Dialog content must fit within `100dvh` and scroll internally when needed.
3. Escape should close dismissible dialogs.
4. Destructive dialogs must use explicit action labels.
5. Mobile dialogs should have safe horizontal padding.

### 10.6 Loading, Empty, Error, Skeleton

Loading:

- Prefer inline progress, skeleton, or streaming text.
- Avoid generic full-page spinners unless the whole page is blocked.

Empty:

- Explain what can be created or explored next.
- Use product language, not dead-end messages.

Error:

- Keep copy short.
- Tell the user what failed and how to retry.
- Keep errors close to the failed action.

Skeleton:

- Match the final layout dimensions.
- Do not create layout shifts when content loads.

### 10.7 AI Streaming

Streaming states should:

- Show that Goose is working
- Preserve readable text rhythm
- Allow cancellation where generation can be long
- Avoid log-like token dumps
- Keep partial content visually connected to the final story or draft

---

## 11. Responsive Rules

### 11.1 Breakpoints

Use Tailwind's mobile-first responsive model:

- Base: iPhone and narrow mobile
- `sm`: large phones / small tablets
- `md`: tablets
- `lg`: desktop
- `xl` and above: wide desktop

### 11.2 iPhone

Rules:

1. Single-column layout by default.
2. No horizontal overflow.
3. Minimum touch target: 44px.
4. Cards and dialogs must fit within viewport width.
5. Labels may collapse, but core actions must remain discoverable.
6. Reader controls must not cover prose.

### 11.3 iPad

Rules:

1. Two-column layouts are allowed when content remains readable.
2. Navigation can show icon + label.
3. Workspace may collapse one side panel before becoming single-column.
4. Dialogs should keep comfortable max width.

### 11.4 Desktop

Rules:

1. Use wider compositions for discovery, library, and workspace.
2. Avoid stretching Reader prose beyond readable line length.
3. Multi-column layouts should have clear ownership per column.
4. Keep repeated card grids scannable.

### 11.5 Workspace Multi-Column Layout

Desktop Workspace:

- Left: chapter and structure
- Center: writing canvas / preview
- Right: AI controls

Tablet:

- Prefer center + one side panel
- Collapse secondary controls if needed

Mobile:

- Single-column
- Panels stack in task order
- Long controls need clear grouping

### 11.6 Reader Width

Reader prose should use a constrained measure. Do not stretch paragraphs across
the full desktop viewport.

Reader max width should prioritize:

- Comfortable line length
- Page-like rhythm
- Accessible font scaling
- Stable bookmark and progress controls

---

## 12. Accessibility, Dark Mode, And Performance

### 12.1 Accessibility

1. Normal text should meet WCAG AA contrast.
2. Use semantic HTML: `main`, `nav`, `article`, `section`, `button`.
3. Preserve heading order.
4. Images need useful `alt`; decorative images use empty `alt`.
5. Icon-only controls require accessible labels.
6. Focus state must be visible.

### 12.2 Dark Mode

Rules:

1. Dark mode must not be an afterthought.
2. Reduce shadow intensity.
3. Use gray surfaces carefully so the app does not become a generic dark SaaS
   dashboard.
4. Keep Goose yellow available for accent and focus.
5. Test Reader separately in dark mode.

### 12.3 Performance

Rules:

1. Animate only `transform` and `opacity` when possible.
2. Use `will-change` sparingly.
3. Do not add heavy client-side animation libraries without approval.
4. Large lists should consider pagination, progressive rendering, or later
   virtualization.
5. Images should specify dimensions and use lazy loading below the fold.

---

## 13. How To Think Before UI Work

Ask these questions before editing:

1. Which product mode is this: Home, Library, Explore, Workspace, Reader,
   Settings, or Public Share?
2. Should this surface feel collectible, quiet, dense, or publication-like?
3. Does an existing component already cover at least 70% of the need?
4. Is this a repeated pattern that belongs in `gb-*` classes or a shared
   component?
5. Does the change preserve dark mode, mobile layout, and loading/error states?
6. Does the copy reinforce Goose Book's book, shelf, story, and publishing
   metaphors?

If the answer is unclear, mark it `TBD` instead of inventing a new design rule.

---

## 14. Current Component Audit Notes

These are known reuse hotspots observed in the current codebase. Treat them as
targets for small future cleanups, not as permission for a large rewrite.

| Area | Observation | Preferred Direction |
| --- | --- | --- |
| Buttons | Several pages repeat primary/secondary button class bundles | Use `gb-button-*` |
| Surfaces | Home, Workspace, public share, and offline pages repeat rounded surface bundles | Use `gb-surface`, `gb-surface-soft`, or local shared components |
| Inputs | Workspace and settings-like panels repeat input styling | Use `gb-input` or extract a field component |
| Dialogs | Dialogs are visually similar but implemented separately | Keep behavior local, align shell styling |
| Reader controls | Reader has specialized controls and should stay visually quieter than app cards | Reuse Reader components, not homepage cards |
| Workspace controls | Dense AI controls repeat labels, selects, sliders, and text areas | Prefer small internal field components and variants |

---

## 15. Component Implementation Checklist

Before shipping any UI change, verify:

- It follows this `docs/DESIGN.md`.
- Existing reusable components/classes were checked first.
- No duplicate UI pattern was introduced.
- No formal UI emoji was added.
- Icons use Phosphor Icons unless the asset is a story/brand sticker.
- Colors use design tokens or justified existing palette values.
- Dark mode is supported.
- Mobile has no horizontal overflow.
- Reader prose remains readable.
- Workspace remains task-structured.
- Loading, empty, and error states are handled when relevant.
- Focus states are visible.
- Motion respects `prefers-reduced-motion`.
- Copy uses Goose Book language instead of enterprise/SaaS language.
