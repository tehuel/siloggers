import { afterEach, describe, expect, test } from "bun:test";
import { act, render } from "@testing-library/react";
import { useContainerWidth } from "./useContainerWidth.ts";

const originalResizeObserver = globalThis.ResizeObserver;

afterEach(() => {
  globalThis.ResizeObserver = originalResizeObserver;
});

function Probe({ fallback }: { fallback?: number }) {
  const [ref, width] = useContainerWidth(fallback);
  return <div ref={ref} data-testid="probe">{width}</div>;
}

describe("useContainerWidth", () => {
  test("falls back to default width and updates when ResizeObserver triggers", () => {
    let measuredWidth = 0;
    let observerCallback: (() => void) | null = null;
    let disconnected = false;

    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) {
        observerCallback = () => cb([], this as unknown as ResizeObserver);
      }
      observe() {}
      unobserve() {}
      disconnect() {
        disconnected = true;
      }
    } as unknown as typeof ResizeObserver;

    const origRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function () {
      return {
        width: measuredWidth,
        height: 100,
        top: 0,
        left: 0,
        bottom: 100,
        right: measuredWidth,
        x: 0,
        y: 0,
        toJSON: () => {},
      } as DOMRect;
    };

    try {
      const { getByTestId, unmount } = render(<Probe fallback={300} />);
      expect(getByTestId("probe").textContent).toBe("300");

      act(() => {
        measuredWidth = 480.4;
        observerCallback?.();
      });
      expect(getByTestId("probe").textContent).toBe("480");

      unmount();
      expect(disconnected).toBe(true);
    } finally {
      HTMLElement.prototype.getBoundingClientRect = origRect;
    }
  });
});
