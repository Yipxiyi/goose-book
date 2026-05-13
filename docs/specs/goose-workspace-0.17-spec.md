# Goose Book 0.17 Spec
## Goose Workspace Publishing Pipeline

Version: 0.17.0
Status: Implemented
Product: Goose Book
Module: Goose Workspace

---

# Vision

Upgrade Goose Workspace from a simple AI story generator into a structured AI-native writing and publishing studio.

The goal of this version is not “one-click book generation”.

The goal is:

- Help users move from idea → outline → manuscript → revision → export
- Make long-form writing maintainable
- Improve generated content quality through structured review passes
- Reduce AI-generated feeling through iterative editing workflows
- Support multiple literary and non-fiction formats

Goose Workspace should evolve into a lightweight publishing pipeline.

---

# Core Philosophy

## Human-in-the-loop

AI assists with:

- planning
- drafting
- revising
- checking
- polishing

Users remain responsible for:

- creative direction
- judgment
- approval
- final editing

---

# Product Positioning

Goose Workspace is no longer just a “story generator”.

It becomes:

> A structured AI writing and publishing workspace.

---

# Primary Goals

## Goal 1 — Structured Long-form Writing

Enable users to manage books as structured projects rather than single text blobs.

## Goal 2 — Improve Content Quality

Introduce review passes and workflow orchestration to improve consistency and reduce hallucinations and repetitive AI writing patterns.

## Goal 3 — Multi-genre Support

Support fiction and non-fiction workflows with genre-aware writing systems.

## Goal 4 — Publishing-ready Output

Allow projects to evolve into exportable reading experiences.

---

# Non-goals

The following are explicitly NOT goals for 0.17:

- Fully autonomous multi-agent writing
- Public social publishing platform
- Collaborative multiplayer editing
- Marketplace system
- Real publisher integrations
- AI replacing the author entirely

---

# Workspace Architecture Upgrade

## Existing Problem

Current Workspace behaves closer to:

- single-generation tool
- isolated draft generator
- one-shot AI workflow

This becomes difficult for:

- long books
- revisions
- continuity
- chapter management
- publishing preparation

---

# New Core Concept: Book Project

Workspace projects become persistent book projects.

## BookProject

```ts
type BookProject = {
  id: string
  title: string
  subtitle?: string

  genre: BookGenre
  language: string

  targetReader?: string
  writingGoal?: string
  tone?: string

  summary?: string
  outline?: OutlineTree

  styleGuide?: StyleGuide

  chapters: Chapter[]

  references?: ReferenceAsset[]

  reviewReports?: ReviewReport[]

  status:
    | "planning"
    | "drafting"
    | "reviewing"
    | "publishing"
    | "completed"

  createdAt: string
  updatedAt: string
}
```

---

# Chapter Model

```ts
type Chapter = {
  id: string
  title: string

  summary?: string

  content: string

  order: number

  status:
    | "planned"
    | "drafting"
    | "reviewing"
    | "revised"
    | "final"

  notes?: string[]
}
```

---

# Supported Writing Types

## Fiction

- Novel
- Short story collection
- Fantasy
- Sci-fi
- Romance
- Mystery

### Fiction-specific systems

- Character profiles
- World building
- Timeline
- Plot arcs
- Foreshadow tracking

---

## Non-fiction

- Memoir
- Essay collection
- Business book
- Self-help
- Tutorial
- Educational guide
- Cultural commentary
- Historical writing

### Non-fiction systems

- Terminology glossary
- Fact review
- Citation support
- Knowledge structure
- Teaching flow analysis

---

# New Workspace Flow

```text
Idea
↓
Project Creation
↓
Book Planning
↓
Outline Generation
↓
Chapter Drafting
↓
Review Passes
↓
Revision
↓
Publishing Preparation
↓
Export
```

---

# New Feature: Writing Setup Wizard

## Purpose

Help users transform raw ideas into structured writing projects.

---

## Supported Entry Modes

### Start from Idea

Example:

> “I want to write a short book about coffee culture.”

System generates:

- audience positioning
- suggested tone
- recommended structure
- chapter ideas
- estimated length

---

### Start from Existing Material

Users can import:

- markdown
- notes
- draft fragments
- generated stories

System restructures them into book projects.

---

### Start Blank

Advanced users can manually build projects.

---

# Outline Workspace

## Core UI Structure

Three-column layout:

```text
Left:
Chapter navigation

Center:
Editor

Right:
AI tools / review / references
```

---

# Outline Features

## Chapter Management

- reorder chapters
- create chapters
- merge chapters
- duplicate chapters
- archive chapters

---

## Outline Generation

Users can:

- generate entire book outline
- generate chapter summaries
- regenerate individual chapters
- expand outline depth

---

## Story Flow Analysis

System checks:

- pacing
- repetition
- missing transitions
- chapter balance

---

# Writing Features

## Chapter Drafting

Each chapter supports:

- generate
- continue writing
- rewrite
- shorten
- expand
- summarize
- improve clarity

---

## Partial Selection Editing

Users can select specific paragraphs and apply:

- rewrite
- tone adjustment
- simplification
- detail expansion
- anti-AI polish

---

## Context-aware Writing

AI receives:

- previous chapters
- outline
- project style guide
- genre metadata

to improve consistency.

---

# New System: Style Guide

Each project contains an editable style guide.

## Example

```text
Tone:
Elegant and reflective

Avoid:
Corporate wording
Generic AI transitions

Prefer:
Concrete imagery
Shorter paragraphs
```

---

# New System: Quality Passes

Internal implementation may use role-based orchestration prompts.

User-facing name:

> Quality Passes

This avoids exposing technical “agent” terminology.

---

# Why Quality Passes Matter

Instead of blindly regenerating entire books, Goose Workspace performs targeted review passes.

This greatly improves:

- consistency
- readability
- structural quality
- tone stability

---

# Supported Quality Passes

## Structure Pass

Checks:

- chapter ordering
- pacing
- missing transitions
- redundant sections

---

## Continuity Pass

Checks:

- timeline consistency
- character consistency
- repeated facts
- conflicting details

---

## Style Pass

Checks:

- tone consistency
- repetitive wording
- AI-sounding phrasing
- readability

---

## Fact Pass

Checks:

- unsupported claims
- suspicious facts
- timeline mismatches
- inconsistent terminology

---

## Publishing Pass

Checks:

- front matter
- chapter formatting
- metadata completeness
- export readiness

---

# Quality Pass Report UI

Reports should be actionable.

Example:

```text
Issue:
Chapter 3 and Chapter 5 explain the same concept.

Suggestion:
Keep the conceptual explanation in Chapter 3.
Convert Chapter 5 into a case-study chapter.

Actions:
[Apply Suggestion]
[Ignore]
[Edit Manually]
```

---

# Agent Harness Architecture

## Important Product Decision

0.17 should NOT introduce autonomous agents operating independently.

Instead:

- role-based orchestration
- sequential review pipeline
- transparent outputs
- user approval required

---

# Internal Agent Roles

Internal prompts may include:

- Planning Agent
- Writing Agent
- Editor Agent
- Style Agent
- Fact-check Agent
- Publishing Agent

However users should mainly interact with:

- tools
- passes
- suggestions

rather than raw agents.

---

# Reader Integration

Workspace output should connect directly with Goose Book Reader.

---

# Reader Features

- automatic markdown chapter parsing
- chapter navigation
- typography improvements
- live preview
- reading mode

---

# Publishing Preparation

## New Publishing Panel

Contains:

- book description
- subtitle
- introduction
- back cover text
- acknowledgements
- export settings

---

# Export Targets

## Initial Targets

- Markdown
- EPUB
- PDF

---

# Cover System

0.17 should improve cover generation and organization.

## Support

- CSS covers
- SVG covers
- template-based layouts
- typography presets

---

# Suggested Database Direction

## Recommended Tables

```text
book_projects
book_chapters
book_assets
book_reviews
book_style_guides
book_exports
```

---

# Suggested AI Pipeline Direction

## Recommended Flow

```text
Project Context
↓
Outline Context
↓
Chapter Context
↓
Targeted Prompt
↓
Quality Pass
↓
Human Approval
```

Avoid giant prompts containing the entire book whenever possible.

---

# Performance Considerations

Because Supabase free tier is limited:

## Recommended Strategy

- store markdown only
- lazy-generate heavy reports
- avoid unnecessary embeddings
- cache review outputs
- avoid storing huge duplicated prompts

---

# Open Questions

## Question 1

Should Quality Pass results be stored historically?

Recommendation:
Yes, lightweight JSON snapshots only.

---

## Question 2

Should projects support branching?

Recommendation:
Not in 0.17.

---

## Question 3

Should EPUB export preserve custom typography?

Recommendation:
Partially.
Avoid heavy font embedding initially.

---

# Success Metrics

## Product Metrics

- average project length
- chapter completion rate
- revision frequency
- export frequency
- returning Workspace usage

---

## Quality Metrics

- reduced repetitive AI wording
- improved chapter consistency
- fewer regeneration loops
- longer user editing sessions

---

# 0.17 Summary

Goose Workspace evolves from:

```text
AI text generator
```

into:

```text
AI-native writing and publishing pipeline
```

The focus of this release is structure, continuity, revision quality, and long-form writing sustainability.
