import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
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

  test("renders entries, updates chart options, deletes entry and deletes track", async () => {
    await localDb.tracks.put(track);
    await localDb.entries.put({
      id: "e-1",
      track_id: "t-1",
      value: 2.5,
      note: "Morning bottle",
      timestamp: "2026-12-05T10:00:00.000Z",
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

    // Change chart range & mode via chart options menu
    fireEvent.click(getByLabelText(t("chartOptionsLabel")));
    fireEvent.click(getByText(t("chartRange30d")));
    await waitFor(async () => {
      expect((await localDb.tracks.get("t-1"))?.chart_range).toBe("30d");
    });

    fireEvent.click(getByLabelText(t("chartModeLine")));
    await waitFor(async () => {
      expect((await localDb.tracks.get("t-1"))?.chart_30d).toBe("line");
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
});
