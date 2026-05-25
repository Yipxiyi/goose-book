# Goose Book 0.21 — Custom Covers, GitHub Comments & Ratings

## Summary

v0.21 extends the v0.20 GitHub Publishing MVP with author-owned interaction
features for GooseHub-published books:

- uploaded custom covers stored in the author's GitHub book repository
- GitHub Discussion-backed reader comments
- GitHub Discussion-backed 1-5 star ratings
- My Publications management for local publication records

The source of truth stays decentralized. Goose Book does not add Supabase
comment, rating, or cover storage for this release.

## Requirements

- Authors may keep the generated procedural cover or upload PNG/JPG/WebP cover
  art up to 8MB.
- Uploaded covers are cropped to a 2:3 publication image and written as
  `cover-custom.webp`; `cover.svg` remains the fallback.
- Publishing may create separate GitHub Discussions for comments and ratings.
- Comments and ratings require a signed-in GitHub user.
- Guests see a GitHub sign-in gate.
- Comment authors may delete their own comments when GitHub grants permission.
- Authors can inspect publication records and interaction status from Profile.
- Ratings are stored as structured markers inside the ratings Discussion and
  are not rendered as normal comments.

## Non-Goals

- No GitHub Issues fallback.
- No guest comments or guest ratings.
- No Supabase comments, ratings, or cover blobs.
- No hidden Goose Book-only moderation layer; moderation uses GitHub deletion
  and Discussion permissions.

## Data Additions

- `PublicationCoverMetadata`
- `GooseHubCommentsConfig`
- `GooseHubComment`
- `GooseHubRatingsConfig`
- `GooseHubRating`
- `GooseHubRatingSummary`

These fields are optional so v0.20 publication records and public shares remain
readable.

## Verification

- Unit coverage for publication package metadata, GitHub Discussion creation,
  rating marker parsing, and rating aggregation.
- Full release verification must include lint, unit tests, Cloudflare Pages
  bundle generation, PR checks, production deploy status, and GitHub Release
  workflow status.
