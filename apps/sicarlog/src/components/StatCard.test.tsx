import { describe, expect, test } from "bun:test";
import { render } from "@testing-library/react";
import { StatCard } from "./StatCard.tsx";

describe("StatCard", () => {
  test("renders label and value", () => {
    const { getByText } = render(<StatCard label="Avg consumption" value="7.5 L/100km" />);
    expect(getByText("Avg consumption")).toBeDefined();
    expect(getByText("7.5 L/100km")).toBeDefined();
  });
});
