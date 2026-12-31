# Siloggers — Suite Architecture & Guidelines

`siloggers` (Simple Loggers) is a monorepo of **separated, independently self-hostable, offline-first PWA trackers** built with **Bun**, **Hono**, **bun:sqlite**, **Dexie.js**, **React 19**, and **Bootstrap 5**.

## Structure

- `packages/core` (`@siloggers/core`): Shared relational SQLite helpers, multi-table LWW sync engine (server + Dexie client), Hono sync/health routes, and typed i18n utilities.
- `apps/sicarlog`: Simple Car Logger (vehicles, fuel logs, expenses).
- `apps/sidaylog`: Simple Daily Logger (habits, numeric metrics, text logs).

## Core Principles

1. **Separated Deployments**: Each app in `apps/*` compiles into its own standalone executable (`bun build --compile`) and has its own `Dockerfile`, `PORT`, and `DB_PATH`.
2. **Offline-First PWA**: All user writes go to IndexedDB (`Dexie.js`) immediately with `synced = 0`, and sync in the background via `/api/sync`.
3. **Relational Data Model**: Every app uses normalized SQLite tables with foreign keys (`PRAGMA foreign_keys = ON`), `updated_at` (epoch ms), and `deleted` (`0 | 1` tombstones) for last-write-wins sync.
4. **Central Auth & User Isolation**: Authentication is handled by an external central proxy injecting `Remote-User` (with `DEV_USER` fallback for local dev); all synced SQLite tables include `user_id` and `/api/sync` scopes reads/writes per user.
5. **Spanish First, i18n-Ready**: All UI copy lives in `src/i18n/es.ts` using `@siloggers/core`'s `createTranslator`.
6. **Cross-App Consistency**: Keep shared features, UX flows, i18n copy, naming, and code patterns consistent across all apps in the suite; extract shared helpers and common strings into `@siloggers/core` instead of letting implementations diverge.
7. **Shared Sync Mechanics**: Use `@siloggers/core/sync` helpers (`saveRecord`, `deleteRecord`, `softDeleteRecords`) for standard sync metadata and tombstone writes. Keep app-specific row selection, cascade transactions, validation, and batch operations in each app.
8. **Thin `app.tsx`, Self-Contained Pages**: Keep each app's `app.tsx` limited to auth, navbar, toast, and exhaustive `switch` routing; colocate page-specific `useLiveQuery` reads, `db.ts` mutations, and `ConfirmModal` dialogs inside each page.

## Git & Commit Rules

- **Branch & PR Workflow**: Never commit directly to `master`. Work on a `feature/*` branch and open a PR against `master`.
- **Conventional Commits**: Use Conventional Commit prefixes (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`) so automated releases (`release-please`) and changelogs work cleanly.
- **Atomic Commits**: Every commit must be an isolated change with a single purpose and a single "why" (never bundle unrelated refactors, features, or fixes into one commit).
- **Explain the Why**: Every commit message must focus on *why* the change is needed—the problem, motivation, or trade-off—rather than describing what files or parts of the app changed (a body is optional when the subject line is enough).
- **PR Descriptions**: Keep PR bodies concise with just the description of changes—omit boilerplate headings like `## Summary` and skip verification/test sections.

## UI & Visual Design

- **Minimal, Low-Chrome UI**: Omit redundant page titles, prefer borderless inputs and subtle `btn-link`/icon controls for secondary actions, and reserve `btn-primary` for primary actions.
- **Quiet Hierarchy**: Use muted secondary headings and place counts subtly below lists rather than in header badges; tuck secondary utilities (e.g., export) into a minimal footer.
- **Bootstrap Utilities First**: Rely on Bootstrap 5 utilities and CSS variables (`theme.css`) rather than custom CSS, and keep motion restrained (no exaggerated or bouncy animations).

