import { describe, expect, test } from "bun:test";
import { render } from "@testing-library/react";
import { SortableGrid } from "./SortableGrid.tsx";

describe("SortableGrid", () => {
  const items = [
    { id: "a", label: "First" },
    { id: "b", label: "Second" },
  ];

  test("renders items in order and passes handleProps unless disabled", () => {
    const { getByText, queryAllByRole, rerender } = render(
      <SortableGrid
        items={items}
        onReorder={() => {}}
        renderItem={(item, ctx) => (
          <div>
            <span>{item.label}</span>
            {ctx.handleProps && (
              <button type="button" ref={ctx.handleProps.ref}>
                drag-{item.id}
              </button>
            )}
          </div>
        )}
      />
    );

    expect(getByText("First")).toBeDefined();
    expect(getByText("Second")).toBeDefined();
    expect(queryAllByRole("button")).toHaveLength(2);

    rerender(
      <SortableGrid
        items={items}
        disabled={true}
        onReorder={() => {}}
        renderItem={(item, ctx) => (
          <div>
            <span>{item.label}</span>
            {ctx.handleProps && (
              <button type="button" ref={ctx.handleProps.ref}>
                drag-{item.id}
              </button>
            )}
          </div>
        )}
      />
    );
    expect(queryAllByRole("button")).toHaveLength(0);
  });
});
