import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { TrackFormPage } from "./TrackFormPage.tsx";

afterEach(async () => {
  await localDb.tracks.clear();
});

describe("TrackFormPage", () => {
  test("creates a new track in localDb and redirects to dashboard", async () => {
    const { container, getByText } = render(<TrackFormPage onToast={() => {}} />);

    fireEvent.change(container.querySelector("#track-name")!, {
      target: { value: "  Water  " },
    });
    fireEvent.click(getByText(t("trackTypeNumeric")));
    fireEvent.click(getByText(t("chartModeBars")));
    fireEvent.change(container.querySelector("#track-description")!, {
      target: { value: "Liters per day" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const tracks = await localDb.tracks.toArray();
      expect(tracks).toHaveLength(1);
      expect(tracks[0]).toMatchObject({
        name: "Water",
        type: "numeric",
        chart_dashboard: "bars",
        description: "Liters per day",
      });
    });
    expect(window.location.hash).toBe("#/");
  });

  test("edits an existing track and shows not-found when track is missing", async () => {
    const { getByText, unmount } = render(
      <TrackFormPage trackId="missing" onToast={() => {}} />
    );
    await waitFor(() => {
      expect(getByText(t("trackNotFound"))).toBeDefined();
    });
    unmount();

    const existing: TrackRecord = {
      id: "t-1",
      name: "Old Track",
      type: "habit",
      description: "Old desc",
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
    await localDb.tracks.put(existing);

    const toasts: string[] = [];
    const { container } = render(
      <TrackFormPage trackId="t-1" onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect((container.querySelector("#track-name") as HTMLInputElement)?.value).toBe(
        "Old Track"
      );
    });

    fireEvent.change(container.querySelector("#track-name")!, {
      target: { value: "Updated Track" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const updated = await localDb.tracks.get("t-1");
      expect(updated?.name).toBe("Updated Track");
      expect(toasts).toEqual([t("trackUpdatedToast")]);
    });
    expect(window.location.hash).toBe("#/tracks/t-1");
  });
});
