import { describe, expect, test } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import { parseSidaylogRoute, useHashRoute } from "./useHashRoute.ts";

describe("sidaylog hash routing", () => {
  test("parseSidaylogRoute resolves all routes and falls back to dashboard", () => {
    expect(parseSidaylogRoute("")).toEqual({ page: "dashboard" });
    expect(parseSidaylogRoute("#/")).toEqual({ page: "dashboard" });
    expect(parseSidaylogRoute("#/unknown")).toEqual({ page: "dashboard" });

    expect(parseSidaylogRoute("#/settings")).toEqual({ page: "settings" });
    expect(parseSidaylogRoute("#/tracks/new")).toEqual({ page: "new-track" });
    expect(parseSidaylogRoute("#/tracks/import")).toEqual({ page: "import" });

    expect(parseSidaylogRoute("#/tracks/abc")).toEqual({
      page: "track",
      trackId: "abc",
    });
    expect(parseSidaylogRoute("#/tracks/my%20track/edit")).toEqual({
      page: "edit-track",
      trackId: "my track",
    });
    expect(parseSidaylogRoute("#/tracks/abc/entries/new")).toEqual({
      page: "new-entry",
      trackId: "abc",
    });
    expect(parseSidaylogRoute("#/tracks/abc/integrations")).toEqual({
      page: "track-integrations",
      trackId: "abc",
    });
    expect(parseSidaylogRoute("#/tracks/abc/webhooks/new")).toEqual({
      page: "new-webhook",
      trackId: "abc",
    });
    expect(parseSidaylogRoute("#/tracks/abc/shares/new")).toEqual({
      page: "new-share",
      trackId: "abc",
    });
  });

  test("useHashRoute tracks initial hash and updates on hashchange", () => {
    window.location.hash = "#/tracks/agua";
    const { result } = renderHook(() => useHashRoute());
    expect(result.current).toEqual({ page: "track", trackId: "agua" });

    act(() => {
      window.location.hash = "#/tracks/agua/entries/new";
      window.dispatchEvent(new Event("hashchange"));
    });
    expect(result.current).toEqual({ page: "new-entry", trackId: "agua" });
  });
});
