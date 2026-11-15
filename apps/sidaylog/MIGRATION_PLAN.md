# Migration Plan (Vertical Slices): `track` → `apps/sidaylog`

Migrate `track/` functionality into `siloggers/apps/sidaylog` using **small vertical slices**: each iteration wires data (`src/db.ts`), copy (`src/i18n/es.ts`), and UI (`src/components/`, `src/app.tsx`) end-to-end so the app is **usable after every single iteration**.

> **Note:** `src/schema.ts` and `src/db.ts` already define `tracks` and `entries` with `user_id`, `updated_at`, and `deleted` tombstones for LWW sync.
> **Charts and time-series visualization are deferred** to the follow-up phase at the end.

---

## Iteration 1: Create & List Tracks
**Result:** You can create tracks (`habit`, `numeric`, `text`) with color/description, see them on the dashboard, and sync them.
- [x] **`src/types.ts`**: Port `TrackType`, `ChartMode`, `TRACK_TYPES`, `TRACK_COLORS`, `defaultChartMode`, `getTrackIcon`, `getTrackTypeLabel`, `parseTrackColor`, `parseTrackType`.
- [x] **`src/db.ts`**: Add `createTrack(input)` (with `slugify` + uniqueness check, `defaultChartMode(type)` defaults, `updated_at`, `deleted: 0`, `synced: 0`, triggering `syncWithServer()`).
- [x] **`src/i18n/es.ts`**: Add dashboard heading, new track button, form labels, and type/color labels.
- [x] **`src/components/Icon.tsx`**: Port inline SVG icons used for track types and buttons.
- [x] **`src/components/TrackFormModal.tsx`**: Controlled Bootstrap modal for creating a track.
- [x] **`src/components/Dashboard.tsx` & `src/app.tsx`**: Render live `localDb.tracks` (`deleted === 0`) as cards with `"Nuevo track"` button.

## Iteration 2: Quick-Log Entries from Dashboard
**Result:** You can log completions, numbers, and notes directly from each track card with toast feedback.
- [x] **`src/db.ts`**: Add `createEntry(input)` (`updated_at`, `deleted: 0`, `synced: 0`, triggering `syncWithServer()`).
- [x] **`src/i18n/es.ts`**: Add quick-log placeholders, `"Completar"`, and entry-logged toast message.
- [x] **`src/components/TrackCard.tsx`**: Add quick-log UI per track type (`habit` button, `numeric` input, `text` input).
- [x] **`src/app.tsx`**: Add lightweight toast notification state for action feedback.

## Iteration 3: Track Detail View & Entry History
**Result:** Clicking a track opens its detail page showing its metadata and recent logged entries.
- [ ] **`src/i18n/es.ts`**: Add detail header, back link, empty history, and date labels.
- [ ] **`src/components/TrackDetail.tsx`**: Render track header + most recent 100 non-deleted `entries` from `localDb` formatted in local `es-AR` time.
- [ ] **`src/app.tsx`**: Wire offline-safe hash routing (`#/` ↔ `#/track/:id`) and link `TrackCard` titles to `#/track/:id`.

## Iteration 4: Log Entry Modal (Custom Timestamp & Note)
**Result:** From a track's detail page, you can log entries with a custom date/time and optional note.
- [ ] **`src/i18n/es.ts`**: Add modal labels (`Valor`, `Nota`, `Fecha y hora`, `Registrar entrada`).
- [ ] **`src/components/LogEntryModal.tsx`**: Controlled modal with `datetime-local` → UTC ISO conversion.
- [ ] **`src/components/TrackDetail.tsx`**: Add `"Registrar entrada"` button opening `LogEntryModal`.

## Iteration 5: Edit Track
**Result:** You can rename a track and update its color or description.
- [ ] **`src/db.ts`**: Add `updateTrack(id, patch)` (`updated_at`, `synced: 0`, triggering `syncWithServer()`).
- [ ] **`src/i18n/es.ts`**: Add edit modal title and save button labels.
- [ ] **`src/components/TrackFormModal.tsx`**: Support edit mode (pre-filled fields, `type` locked).
- [ ] **`src/components/TrackDetail.tsx`**: Add `"Editar"` button opening `TrackFormModal` in edit mode.

## Iteration 6: Delete Entries & Delete Tracks (Soft-Delete Cascade)
**Result:** You can safely delete individual entries or entire tracks with confirmation, syncing tombstones cleanly.
- [ ] **`src/db.ts`**: Add `deleteEntry(entryId)` and `deleteTrack(id)` (Dexie `rw` transaction soft-deleting the track and all its non-deleted `entries`).
- [ ] **`src/i18n/es.ts`**: Add confirmation prompts and delete toast messages.
- [ ] **`src/components/ConfirmModal.tsx`**: Reusable controlled confirmation modal.
- [ ] **`src/components/TrackDetail.tsx`**: Wire entry delete buttons and track `"Eliminar"` button (navigating back to `#/` after delete).
- [ ] **`test/schema.test.ts`**: Verify soft-deleted tracks and entries sync via `/api/sync` without foreign-key errors.

## Iteration 7: Dashboard Search & Empty States
**Result:** You can filter tracks live by name or description and see clear empty states.
- [ ] **`src/i18n/es.ts`**: Add search placeholder, clear label, and empty-state copy.
- [ ] **`src/components/Dashboard.tsx`**: Add search input with clear button + empty states for zero tracks / zero matches.

## Iteration 8: Offline JSON Export & Theme Toggle
**Result:** You can export all local data to JSON offline and toggle light/dark theme.
- [ ] **`src/db.ts`**: Add `exportAllData()` reading non-deleted tracks and entries from `localDb`.
- [ ] **`src/components/Dashboard.tsx`**: Add `"Exportar JSON"` button triggering `sidaylog-export-YYYY-MM-DD.json` download.
- [ ] **`src/app.tsx`**: Add optional light/dark theme toggle in navbar persisted in `localStorage`.
- [ ] Verify `bun run typecheck` and `bun test` pass cleanly.

---

## Follow-up Phase (Deferred): Charts & Time Series
- [ ] Port `series.ts` (`buildDailySeries`, `buildMonthlySeries`, `getTrackSeries`) operating on Dexie `entries`.
- [ ] Add `GridChart`, `BarsChart`, `LineChart`, and `Chart` components.
- [ ] Add mini charts to `TrackCard`, period switcher (`7d`, `30d`, `12m`) + full chart to `TrackDetail`, and per-view chart mode selectors to `TrackFormModal`.
- [ ] Port `series.test.ts` unit tests.
