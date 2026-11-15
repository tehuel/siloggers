---
name: dnd-kit-sortable-grid
description: >-
  Use when implementing or refactoring drag-and-drop sortable grids/lists with
  @dnd-kit in React, especially with handle-only mobile/desktop dragging or
  async/reactive persistence (e.g., Dexie useLiveQuery, IndexedDB, or API mutations).
---

# @dnd-kit Sortable Grid Pattern

Use this recipe to avoid exaggerated drop animations, sibling post-drop jumps,
and 1-frame snap-back flicker when persisting order asynchronously.

## Core Rules

1. **Handle-only activation**:
   - Attach `attributes`, `listeners`, and `touchAction: "none"` only to the
     dedicated drag handle button—never to the entire card.
   - Configure `PointerSensor` with `activationConstraint: { distance: 8 }` so
     taps/clicks still work cleanly on mobile and desktop. Omit `KeyboardSensor`
     unless keyboard reordering is explicitly required.
2. **No exaggerated drop animation or sibling jumps**:
   - Render the dragged preview in `<DragOverlay dropAnimation={null}>`.
   - Hide the original item while dragging (`opacity: isDragging ? 0 : 1`).
   - Pass `animateLayoutChanges: () => false` to `useSortable`.
3. **Eliminate async persistence flicker**:
   - Maintain `optimisticIds: string[] | null` state.
   - On `onDragEnd`, compute `arrayMove`, set `optimisticIds` immediately, and
     fire `onReorder(reorderedItems)`.
   - Clear `optimisticIds` in an effect only once the upstream `items` prop
     matches `optimisticIds` (or its length/membership changes externally).
4. **Encapsulate the library**:
   - Keep all `@dnd-kit/*` imports inside a generic `<SortableGrid<T extends { id: string }>>`
     component. Domain cards should only receive `handleProps`, `isDragging`, and `isOverlay`.

## Verification

- Dragging on desktop and touch does not scroll the page from the handle, while
  scrolling from card body still works.
- Dropping a card shows zero snap-back flicker and no sibling card jump.
