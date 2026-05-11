
# Goose Book v0.12 — GooseHub Registry

## Vision

GooseHub is an open publishing registry for AI-native books.

Inspired by:
- npm
- Homebrew
- ClawHub
- package registries
- indie publishing ecosystems

Goal:
Allow Goose Book to scale publishing WITHOUT becoming a heavy centralized content platform.

---

# Core Philosophy

## Metadata-first

GooseHub should primarily store:
- metadata
- indexes
- discovery information

NOT:
- massive raw book databases
- expensive centralized hosting

---

# Product Goals

## Primary Goals

### 1. Low-cost Publishing
Reduce infrastructure costs.

### 2. Open Ecosystem
Support self-hosted publishing.

### 3. Decentralized Content
Allow users to own content hosting.

### 4. Discoverability
Provide searchable public registry.

---

# Registry Architecture

## Registry Responsibilities

### Stores
- title
- description
- cover URL
- author
- bundle URL
- tags
- version
- language

### Does NOT Store
- private drafts
- raw AI memory
- unpublished assets
- API keys

---

# Book Bundle System

## Bundle Structure

goose-book/
- manifest.json
- book.json
- chapters/
- assets/
- cover.svg

---

# Manifest File

## Metadata
Contains:
- title
- version
- author
- genres
- chapter index
- compatibility version

---

# Publishing Targets

## Official Targets
- GooseHub Registry

## External Targets
- GitHub repo
- GitHub Gist
- Cloudflare Pages
- Vercel
- Self-hosted domains

---

# Self-hosted Publishing

## Goals
Allow:
- independent creators
- open-source communities
- private libraries
- forkable ecosystems

---

# Registry Submission Flow

## Flow

1. Generate bundle
2. Validate manifest
3. Validate metadata
4. Upload or reference host
5. Submit registry entry
6. Index book

---

# Discovery System

## Search
Support:
- title
- author
- tags
- genre
- language

## Collections
- trending
- new
- editor picks
- hidden gems

---

# Infrastructure Strategy

## Cost Reduction

### Use:
- static rendering
- edge cache
- metadata indexing

### Avoid:
- storing full text centrally
- realtime feed infra
- heavy search clusters

---

# Open Publishing Philosophy

GooseHub should feel:
- open
- indie
- literary
- remixable

NOT:
- corporate app store
- engagement algorithm machine

---

# Future Compatibility

## Future Features
- remix
- forking
- collaborative universes
- plugin-based rendering
