import { describe, expect, test } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import { useHashRoute } from "./useHashRoute.ts";

describe("sicarlog useHashRoute", () => {
  test("tracks initial hash route and updates on hashchange", () => {
    window.location.hash = "#/fuel";
    const { result } = renderHook(() => useHashRoute());
    expect(result.current).toEqual({ page: "fuel" });

    act(() => {
      window.location.hash = "#/vehicles/v1/edit";
      window.dispatchEvent(new Event("hashchange"));
    });
    expect(result.current).toEqual({ page: "add-vehicle", editId: "v1" });
  });
});
