---
name: react-hooks-extraction
description: >-
  Use when migrating or refactoring a React app to keep root/page components thin
  and extract reusable browser, auth/sync, routing, and UI dismissal hooks.
---

# React Hooks & Component Extraction Checklist

Apply these extractions when migrating or cleaning up React apps:

1. **Keep `app.tsx` as composition only**:
   - Extract auth/session + online/offline + sync state into `useAuthSync()`.
   - Extract theme persistence (`localStorage` + `data-bs-theme`) into `useTheme()`.
   - Extract hash/route parsing (`hashchange`) into `useHashRoute()` / `useHashTrackId()`.
2. **Deduplicate DOM dismissal listeners (`useDismiss.ts`)**:
   - Extract `useEscapeKey(active, onEscape)` and `useClickOutside(ref, active, onClickOutside)`.
   - Store callbacks in `useRef` inside the hook so callers can pass inline
     lambdas without re-binding `window`/`document` listeners on every render.
3. **Accessible modal IDs**:
   - Use React `useId()` for `aria-labelledby` rather than hardcoded DOM IDs.
4. **Isolate third-party UI libraries**:
   - Wrap libraries like `@dnd-kit` in generic presentational/container
     components (`SortableGrid`) so domain components stay decoupled.
