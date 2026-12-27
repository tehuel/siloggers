import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { AddWebhookPage } from "./AddWebhookPage.tsx";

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
  await localDb.webhooks.clear();
});

describe("sidaylog AddWebhookPage", () => {
  test("shows not-found for unknown track and creates webhook for numeric track", async () => {
    const { getByText, unmount } = render(
      <AddWebhookPage trackId="missing" onToast={() => {}} />
    );
    await waitFor(() => {
      expect(getByText(t("trackNotFound"))).toBeDefined();
    });
    unmount();

    await localDb.tracks.put(numericTrack);
    const toasts: string[] = [];
    const { container } = render(
      <AddWebhookPage trackId="t-num" onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(container.querySelector("#webhook-label")).not.toBeNull();
    });

    fireEvent.change(container.querySelector("#webhook-label")!, {
      target: { value: "Watch button" },
    });
    fireEvent.change(container.querySelector("#webhook-default-value")!, {
      target: { value: "0.5" },
    });
    fireEvent.change(container.querySelector("#webhook-default-note")!, {
      target: { value: "Glass" },
    });
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(async () => {
      const hooks = await localDb.webhooks.toArray();
      expect(hooks).toHaveLength(1);
      expect(hooks[0]).toMatchObject({
        track_id: "t-num",
        label: "Watch button",
        default_value: 0.5,
        default_note: "Glass",
      });
    });
    expect(toasts).toEqual([t("webhookCreatedToast")]);
    expect(window.location.hash).toBe("#/tracks/t-num/integrations");
  });
});
