import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { Dashboard } from "./Dashboard.tsx";

function makeTrack(id: string, name: string, description?: string): TrackRecord {
  return {
    id,
    name,
    type: "habit",
    description,
    chart_dashboard: "grid",
    chart_7d: "grid",
    chart_30d: "grid",
    chart_12m: "grid",
    chart_range: "7d",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: 1000,
    deleted: 0,
    synced: 1,
  };
}

afterEach(async () => {
  await localDb.tracks.clear();
  await localDb.entries.clear();
  await localDb.track_members.clear();
});

describe("Dashboard", () => {
  test("renders empty state when there are no tracks", async () => {
    const { getByText } = render(<Dashboard onToast={() => {}} />);
    await waitFor(() => {
      expect(getByText(t("noTracksTitle"))).toBeDefined();
    });
  });

  test("waits for initialSyncDone before rendering empty state", async () => {
    const { queryByText, getByText, rerender } = render(
      <Dashboard initialSyncDone={false} onToast={() => {}} />
    );

    expect(queryByText(t("noTracksTitle"))).toBeNull();

    rerender(<Dashboard initialSyncDone={true} onToast={() => {}} />);
    await waitFor(() => {
      expect(getByText(t("noTracksTitle"))).toBeDefined();
    });
  });

  test("renders tracks, filters by search query, and clears search", async () => {
    await localDb.tracks.bulkPut([
      makeTrack("t1", "Water", "Stay hydrated"),
      makeTrack("t2", "Reading", "Books"),
    ]);

    const { getByText, queryByText, getByPlaceholderText, getByLabelText } =
      render(<Dashboard onToast={() => {}} />);

    await waitFor(() => {
      expect(getByText("Water")).toBeDefined();
      expect(getByText("Reading")).toBeDefined();
    });

    const search = getByPlaceholderText(t("searchPlaceholder"));
    fireEvent.change(search, { target: { value: "hydrated" } });
    expect(getByText("Water")).toBeDefined();
    expect(queryByText("Reading")).toBeNull();

    // Non-matching query shows empty search state
    fireEvent.change(search, { target: { value: "zzzz" } });
    expect(getByText(t("noSearchMatchesTitle"))).toBeDefined();

    // Clear restores all tracks
    fireEvent.click(getByLabelText(t("clearSearch")));
    expect(getByText("Water")).toBeDefined();
    expect(getByText("Reading")).toBeDefined();
  });
});
