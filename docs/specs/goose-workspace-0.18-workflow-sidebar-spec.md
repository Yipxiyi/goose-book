# Goose Workspace 0.18 Spec
## AI-Native Workflow Sidebar

Version: 0.18.0  
Status: Draft  
Module: Goose Workspace

---

# Vision

Goose Workspace evolves into an AI-native writing operating system.

Instead of behaving like a traditional editor with scattered tools, the entire writing experience becomes a unified workflow-driven interface.

The core interaction model is:

Project Context
→ Workflow Sidebar
→ Contextual AI Actions
→ Structured Writing Pipeline

---

# Core Product Direction

0.18 focuses on:

- reducing user input burden
- minimizing manual project setup
- increasing AI-assisted automation
- consolidating fragmented tools
- transforming the existing right-side tools panel into an intelligent workflow sidebar

---

# Core UX Philosophy

## Principle 1 — Users Should Start Writing Immediately

Users should never face:

- giant setup forms
- complicated project initialization
- overwhelming configuration

The system should infer as much as possible automatically.

---

## Principle 2 — AI Should Lead the Workflow

Instead of asking users to configure everything manually, the system should proactively infer:

- genre
- tone
- structure
- writing direction
- workflow requirements

---

## Principle 3 — One Unified Sidebar

0.18 replaces the current fragmented right-side tools area with:

Workflow Sidebar

The sidebar becomes:

- workflow navigator
- AI orchestration layer
- contextual tool system
- project memory surface
- progress tracker

---

# New Workspace Layout

## Previous Layout

Left:
- Chapter list

Center:
- Editor

Right:
- Independent tools

---

## New Layout

Left:
- Project / Chapter Navigation

Center:
- Writing Workspace

Right:
- Workflow Sidebar

---

# Workflow Sidebar Structure

PLAN
- Idea & Positioning
- Research (Optional)
- Structure Planning
- Outline

WRITE
- Assets (Conditional)
- Drafting
- Chapter Workflow

REVIEW
- Structural Review
- Style Review
- Fact Review (Conditional)
- Proofreading

PUBLISH
- Publishing Package
- Export
- GooseHub Publish

---

# Sidebar UX Behavior

## Compact by Default

Only display:

- current stage
- recommended next actions
- essential controls

Advanced tools remain collapsible.

---

## Contextual Expansion

When selecting a chapter:

Show:
- chapter summary
- rewrite tools
- style review
- continuity check

Hide unrelated publishing controls.

---

## Progressive Disclosure

The UI should gradually reveal deeper capabilities only when relevant.

Avoid overwhelming users.

---

# PLAN

## 1. Idea & Positioning
Required: YES

Minimal user input.

Example:

“I want to write a reflective short book about modern loneliness.”

AI automatically infers:

- genre
- audience
- tone
- writing style
- structure direction

Generated Outputs:

- Working title
- Audience
- Tone
- Book summary
- Suggested direction

Sidebar Actions:

- Refine Idea
- Expand Concept
- Change Tone
- Generate Variants

---

## 2. Research
Required: OPTIONAL

Visible only when relevant.

Visible for:
- history
- business
- educational
- memoir
- cultural analysis

Sidebar Actions:

- Summarize notes
- Extract insights
- Organize references

---

## 3. Structure Planning
Required: YES

AI automatically proposes:

- chapter count
- pacing
- structure
- progression model

Sidebar Actions:

- Generate Structure
- Rebalance Pacing
- Expand Sections
- Simplify Structure

---

## 4. Outline
Required: YES

The system generates chapter outlines automatically.

Sidebar displays:

- Chapter Progress
- Estimated Length
- Narrative Balance

---

# WRITE

## 5. Assets
Required: CONDITIONAL

Fiction:
- Characters
- Timeline
- World-building

Non-fiction:
- Terminology
- References
- Concepts

AI proactively suggests creating assets automatically.

Example:

“I detected recurring characters.
Would you like to generate character profiles?”

---

## 6. Drafting
Required: YES

The sidebar becomes the AI command surface.

Supported Actions:

- Continue Writing
- Rewrite
- Shorten
- Expand
- Simplify
- Improve Rhythm
- Anti-AI Polish

Users should not need prompt engineering.

---

## Context-aware Writing

AI automatically considers:

- previous chapters
- outline
- style guide
- character information
- timeline continuity

---

## 7. Chapter Workflow
Required: YES

Chapter statuses:

- Planned
- Drafting
- Reviewing
- Revised
- Final

Sidebar displays:

- chapter health
- unresolved issues
- AI suggestions
- progress indicators

---

# REVIEW

## 8. Structural Review
Required: YES

Checks:

- pacing
- repetition
- weak sections
- transition gaps
- chapter balance

Sidebar displays:

- detected issues
- suggested fixes
- quick actions

---

## 9. Style Review
Required: YES

Goal:
Reduce AI-generated feeling.

Checks:

- repetitive structure
- unnatural transitions
- generic wording
- tone inconsistency

Sidebar Actions:

- Humanize Writing
- Improve Rhythm
- Reduce Repetition
- Strengthen Voice

---

## 10. Fact Review
Required: CONDITIONAL

Visible only when factual validation matters.

Checks:

- unsupported claims
- terminology inconsistency
- timeline conflicts

---

## 11. Proofreading
Required: YES

Checks:

- grammar
- punctuation
- formatting
- consistency

Sidebar Actions:

- Fix All
- Review Individually
- Normalize Formatting

---

# PUBLISH

## 12. Publishing Package
Required: YES

AI automatically generates:

- Subtitle
- Book description
- Introduction
- Author note
- Metadata
- Back cover copy

Minimal manual input required.

---

## 13. Export
Required: YES

Supported formats:

- Markdown
- EPUB
- PDF

Future:
- DOCX
- Print layouts

---

## 14. GooseHub Publish
Required: OPTIONAL

Publishing flow:

Draft
→ Review
→ Export
→ Publish to GooseHub

Users can:

- publish publicly
- publish privately
- generate share links
- configure covers
- configure visibility

without leaving Workspace.

---

# Existing Tool Consolidation

0.18 merges all fragmented tools into workflow-aware actions.

Instead of isolated tools:

Rewrite

The sidebar presents:

Style Review
- Rewrite Paragraph
- Improve Flow
- Reduce AI Tone

---

# Sidebar as AI Orchestration Surface

The sidebar becomes:

AI-native control center

rather than a passive tool drawer.

---

# Genre-aware Workflow

## Fiction Example

PLAN
- Idea
- Structure
- Outline

WRITE
- Characters
- Timeline
- Drafting

REVIEW
- Continuity
- Style Review
- Proofreading

PUBLISH
- Export
- GooseHub

---

## Educational Book Example

PLAN
- Idea
- Research
- Structure
- Outline

WRITE
- Terminology
- References
- Drafting

REVIEW
- Fact Review
- Style Review
- Proofreading

PUBLISH
- Publishing Package
- Export
- GooseHub

---

# Design Direction

The sidebar should feel:

- calm
- editorial
- Apple-inspired
- lightweight
- minimal
- glass-like

---

# Core Product Principle

Goose Workspace evolves into:

An AI-native writing operating system.

Not merely:

A document editor with AI buttons.
