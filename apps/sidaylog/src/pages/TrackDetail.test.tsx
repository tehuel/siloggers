import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
import { subDays } from "date-fns";
import { commonT } from "@siloggers/core/i18n";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { TrackDetail } from "./TrackDetail.tsx";

const track: TrackRecord = {
  id: "t-1",
  name: "Water",
  type: "numeric",
  description: "Daily intake",
  color: "#0d6efd",
  chart_dashboard: "bars",
  chart_7d: "bars",
  chart_30d: "bars",
  chart_12m: "bars",
  chart_range: "7d",
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: 1000,
  deleted: 0,
  synced: 1,
};

afterEach(async () => {
  await localDb.tracks.clear();
  await localDb.entries.clear();
  await localDb.track_members.clear();
});

describe("TrackDetail", () => {
  test("renders not-found when track is missing", async () => {
    const { getByText } = render(
      <TrackDetail trackId="missing" onToast={() => {}} />
    );
    await waitFor(() => {
      expect(getByText(t("trackNotFound"))).toBeDefined();
    });
  });

  test("renders entries, updates chart mode for active time frame without persisting chart_range, deletes entry and track", async () => {
    await localDb.tracks.put(track);
    await localDb.entries.put({
      id: "e-1",
      track_id: "t-1",
      value: 2.5,
      note: "Morning bottle",
      timestamp: subDays(new Date(), 2).toISOString(),
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    });

    const toasts: string[] = [];
    const { getByText, getByLabelText, getByRole } = render(
      <TrackDetail trackId="t-1" onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(getByText("Water")).toBeDefined();
      expect(getByText("Morning bottle")).toBeDefined();
    });

    // Select 30d via unified time frame filter (ephemeral; chart_range stays unchanged)
    fireEvent.click(getByRole("button", { name: commonT("timeFrame30d") }));
    expect((await localDb.tracks.get("t-1"))?.chart_range).toBe("7d");

    // Change chart mode via chart options menu — updates chart_30d
    fireEvent.click(getByLabelText(t("chartOptionsLabel")));
    fireEvent.click(getByLabelText(t("chartModeLine")));
    await waitFor(async () => {
      expect((await localDb.tracks.get("t-1"))?.chart_30d).toBe("line");
      expect((await localDb.tracks.get("t-1"))?.chart_range).toBe("7d");
    });

    // Delete entry via confirmation modal
    fireEvent.click(getByLabelText(t("deleteEntryLabel")));
    fireEvent.click(within(getByRole("dialog")).getByText(commonT("deleteAction")));
    await waitFor(async () => {
      expect((await localDb.entries.get("e-1"))?.deleted).toBe(1);
      expect(toasts).toContain(t("entryDeletedToast"));
    });

    // Delete track via ResourceActions + confirmation modal
    fireEvent.click(getByLabelText(commonT("deleteAction")));
    fireEvent.click(within(getByRole("dialog")).getByText(commonT("deleteAction")));
    await waitFor(async () => {
      expect((await localDb.tracks.get("t-1"))?.deleted).toBe(1);
      expect(toasts).toContain(t("trackDeletedToast"));
    });
    expect(window.location.hash).toBe("#/");
  });

  test("shows numeric summary strip and filters entries and summary by time frame", async () => {
    const now = new Date();
    await localDb.tracks.put(track);
    await localDb.entries.bulkPut([
      {
        id: "e-recent",
        track_id: "t-1",
        value: 2,
        note: "Recent entry",
        timestamp: subDays(now, 1).toISOString(),
        updated_at: 2000,
        deleted: 0,
        synced: 1,
      },
      {
        id: "e-old",
        track_id: "t-1",
        value: 6,
        note: "Old entry",
        timestamp: subDays(now, 40).toISOString(),
        updated_at: 1000,
        deleted: 0,
        synced: 1,
      },
      {
        id: "e-ancient",
        track_id: "t-1",
        value: 10,
        note: "Ancient entry",
        timestamp: subDays(now, 400).toISOString(),
        updated_at: 500,
        deleted: 0,
        synced: 1,
      },
    ]);

    const { getByText, queryByText, getByRole } = render(
      <TrackDetail trackId="t-1" onToast={() => {}} />
    );

    await waitFor(() => {
      expect(getByText("Recent entry")).toBeDefined();
      expect(getByText("Old entry")).toBeDefined();
      expect(getByText("Ancient entry")).toBeDefined();
    });

    // All: Total 18, Average 6, Min - Max 2 – 10
    expect(getByText("18")).toBeDefined();
    expect(getByText("2 – 10")).toBeDefined();

    // 7d: only Recent entry (Total 2, Min - Max 2 – 2)
    fireEvent.click(getByRole("button", { name: commonT("timeFrame7d") }));
    expect(getByText("Recent entry")).toBeDefined();
    expect(queryByText("Old entry")).toBeNull();
    expect(queryByText("Ancient entry")).toBeNull();
    expect(getByText("2 – 2")).toBeDefined();

    // Remove recent & old to verify empty state inside 7d
    await localDb.entries.delete("e-recent");
    await localDb.entries.delete("e-old");
    await waitFor(() => {
      expect(getByText(t("noItemsInTimeFrame"))).toBeDefined();
    });
  });

  test("shows active days and entries count for habit tracks", async () => {
    const now = new Date();
    const habitTrack: TrackRecord = {
      ...track,
      id: "t-habit",
      name: "Walk",
      type: "habit",
      chart_dashboard: "grid",
      chart_7d: "grid",
      chart_30d: "grid",
      chart_12m: "grid",
    };
    await localDb.tracks.put(habitTrack);
    await localDb.entries.bulkPut([
      {
        id: "h-1",
        track_id: "t-habit",
        note: "Morning walk",
        timestamp: subDays(now, 1).toISOString(),
        updated_at: 2000,
        deleted: 0,
        synced: 1,
      },
      {
        id: "h-2",
        track_id: "t-habit",
        note: "Evening walk",
        timestamp: subDays(now, 1).toISOString(),
        updated_at: 2001,
        deleted: 0,
        synced: 1,
      },
      {
        id: "h-3",
        track_id: "t-habit",
        note: "Another day",
        timestamp: subDays(now, 2).toISOString(),
        updated_at: 2002,
        deleted: 0,
        synced: 1,
      },
    ]);

    const { getByText } = render(
      <TrackDetail trackId="t-habit" onToast={() => {}} />
    );

    await waitFor(() => {
      expect(getByText(t("summaryActiveDaysLabel"))).toBeDefined();
      expect(getByText(t("summaryEntriesLabel"))).toBeDefined();
    });
    expect(getByText("2")).toBeDefined();
    expect(getByText("3")).toBeDefined();
  });
});
