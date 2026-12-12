import { describe, expect, test } from "bun:test";
import { parseSidaylogRoute } from "./useHashRoute.ts";

describe("parseSidaylogRoute", () => {
  test("parses integrations and new share hash routes", () => {
    expect(parseSidaylogRoute("#/tracks/abc/integrations")).toEqual({
      page: "track-integrations",
      trackId: "abc",
    });
    expect(parseSidaylogRoute("#/tracks/abc/shares/new")).toEqual({
      page: "new-share",
      trackId: "abc",
    });
  });
});
