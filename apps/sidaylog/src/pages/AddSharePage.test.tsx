import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { AddSharePage } from "./AddSharePage.tsx";

const track: TrackRecord = {
  id: "t-1",
  name: "Exercise",
  type: "habit",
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

afterEach(async () => {
  await localDb.tracks.clear();
  await localDb.shares.clear();
});

describe("AddSharePage", () => {
  test("shows not-found for unknown track and creates share with selected range and timezone", async () => {
    const { getByText, unmount } = render(
      <AddSharePage trackId="missing" onToast={() => {}} />
    );
    await waitFor(() => {
      expect(getByText(t("trackNotFound"))).toBeDefined();
    });
    unmount();

    await localDb.tracks.put(track);
    const toasts: string[] = [];
    const { container, getByText: getByText2, getByLabelText } = render(
      <AddSharePage trackId="t-1" onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(container.querySelector("#share-label")).not.toBeNull();
    });

    fireEvent.change(container.querySelector("#share-label")!, {
      target: { value: "Portfolio" },
    });
    fireEvent.click(getByText2(t("chartRange12m")));
    const tzDisplay = () =>
      container.querySelector(".font-monospace")!.textContent!;
    const initialTz = tzDisplay();
    const stepBtn = (getByLabelText("+1h") as HTMLButtonElement).disabled
      ? getByLabelText("-1h")
      : getByLabelText("+1h");
    fireEvent.click(stepBtn);
    const updatedTz = tzDisplay();
    expect(updatedTz).not.toBe(initialTz);
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const shares = await localDb.shares.toArray();
      expect(shares).toHaveLength(1);
      expect(shares[0]).toMatchObject({
        track_id: "t-1",
        label: "Portfolio",
        range: "12m",
        timezone: updatedTz,
      });
    });
    expect(toasts).toEqual([t("shareCreatedToast")]);
    expect(window.location.hash).toBe("#/tracks/t-1/integrations");
  });
});
