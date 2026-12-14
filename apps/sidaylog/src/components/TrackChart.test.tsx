import { describe, expect, test } from "bun:test";
import { render } from "@testing-library/react";
import { TrackChart } from "./TrackChart.tsx";

describe("TrackChart", () => {
  const track = { name: "Water", type: "numeric" as const, color: "#0d6efd" };

  test("renders the selected chart mode with aria-label and range", () => {
    for (const mode of ["grid", "bars", "line"] as const) {
      const { container, unmount } = render(
        <TrackChart
          track={track}
          entries={[]}
          mode={mode}
          range="7d"
          height={80}
        />
      );
      const svg = container.querySelector("svg");
      expect(svg).not.toBeNull();
      expect(svg?.getAttribute("aria-label")).toBe("Water (7d)");
      unmount();
    }
  });
});
