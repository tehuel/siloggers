import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { LogEntryPage } from "./LogEntryPage.tsx";

function makeTrack(overrides: Partial<TrackRecord> = {}): TrackRecord {
  return {
    id: "t-num",
    name: "Weight",
    type: "numeric",
    chart_dashboard: "line",
    chart_7d: "line",
    chart_30d: "line",
    chart_12m: "line",
    chart_range: "7d",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: 1000,
    deleted: 0,
    synced: 1,
    ...overrides,
  };
}

afterEach(async () => {
  await localDb.tracks.clear();
  await localDb.entries.clear();
});

describe("LogEntryPage", () => {
  test("shows not-found when track does not exist", async () => {
    const { getByText } = render(
      <LogEntryPage trackId="missing" onToast={() => {}} />
    );
    await waitFor(() => {
      expect(getByText(t("trackNotFound"))).toBeDefined();
    });
  });

  test("logs a numeric entry into localDb, shows toast, and navigates back", async () => {
    await localDb.tracks.put(makeTrack());
    const toasts: string[] = [];

    const { container } = render(
      <LogEntryPage trackId="t-num" onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(container.querySelector("#entry-value")).not.toBeNull();
    });

    fireEvent.change(container.querySelector("#entry-value")!, {
      target: { value: "78.5" },
    });
    fireEvent.change(container.querySelector("#entry-note")!, {
      target: { value: "Morning" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const entries = await localDb.entries.where("track_id").equals("t-num").toArray();
      expect(entries).toHaveLength(1);
      expect(entries[0]?.value).toBe(78.5);
      expect(entries[0]?.note).toBe("Morning");
    });
    expect(toasts).toEqual([t("entryLoggedToast", "Weight")]);
    expect(window.location.hash).toBe("#/tracks/t-num");
  });
});
