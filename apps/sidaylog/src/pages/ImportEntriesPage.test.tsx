import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { ImportEntriesPage } from "./ImportEntriesPage.tsx";

const numericTrack: TrackRecord = {
  id: "t-num",
  name: "Water",
  type: "numeric",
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
});

describe("ImportEntriesPage", () => {
  test("renders empty state when user has no tracks", async () => {
    const { getByText } = render(<ImportEntriesPage onToast={() => {}} />);
    await waitFor(() => {
      expect(getByText(t("noTracksTitle"))).toBeDefined();
    });
  });

  test("validates missing timestamp column and imports valid CSV entries into localDb", async () => {
    await localDb.tracks.put(numericTrack);
    const toasts: string[] = [];

    const { container, getByText } = render(
      <ImportEntriesPage onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(container.querySelector("#import-file")).not.toBeNull();
    });

    const fileInput = container.querySelector("#import-file") as HTMLInputElement;

    // Invalid CSV missing timestamp
    const badFile = new File(["value,note\n1,a"], "bad.csv", { type: "text/csv" });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    await waitFor(() => {
      expect(container.querySelector(".text-danger")).not.toBeNull();
    });

    // Valid CSV
    const goodCsv = [
      "timestamp,value,note",
      "2026-12-01T10:00:00Z,1.5,Morning",
      "2026-12-02T10:00:00Z,2.0,Afternoon",
    ].join("\n");
    const goodFile = new File([goodCsv], "entries.csv", { type: "text/csv" });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });

    await waitFor(() => {
      expect(getByText(t("importSummaryReady", 2))).toBeDefined();
    });

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      expect(await localDb.entries.count()).toBe(2);
      expect(toasts).toEqual([t("importResultToast", 2, 0)]);
    });
    expect(window.location.hash).toBe("#/tracks/t-num");
  });
});
