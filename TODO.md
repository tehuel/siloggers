# TODO

## Charts & Time Series (`apps/sidaylog`)
- [ ] Port `series.ts` (`buildDailySeries`, `buildMonthlySeries`, `getTrackSeries`) operating on Dexie `entries`.
- [ ] Add `GridChart`, `BarsChart`, `LineChart`, and `Chart` components.
- [ ] Add mini charts to `TrackCard`, period switcher (`7d`, `30d`, `12m`) + full chart to `TrackDetail`, and per-view chart mode selectors to `TrackFormPage`.
- [ ] Port `series.test.ts` unit tests.

## Core & Simplifications (`packages/core`)
- [ ] Evaluate an input validation library (e.g. `zod` or `valibot`) for webhooks, sync payloads, and CSV importers.
- [ ] Replace hardcoded SVG icon paths in `core/ui` with an SVG icon library (e.g. `lucide-react`).
- [ ] Split `packages/core/src/ui.tsx` into modular components re-exported from `@siloggers/core/ui`.
- [ ] Migrate `Modal` / `ConfirmModal` to native HTML `<dialog>`.
