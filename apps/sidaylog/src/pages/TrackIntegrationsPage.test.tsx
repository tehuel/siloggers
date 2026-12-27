import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { commonT } from "@siloggers/core/i18n";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { TrackIntegrationsPage } from "./TrackIntegrationsPage.tsx";

const track: TrackRecord = {
  id: "t-1",
  name: "Water",
  user_id: "alice",
  type: "numeric",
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
  await localDb.track_members.clear();
  await localDb.webhooks.clear();
  await localDb.shares.clear();
});

describe("TrackIntegrationsPage", () => {
  test("renders not-found when track is missing", async () => {
    const { getByText } = render(
      <TrackIntegrationsPage trackId="missing" onToast={() => {}} />
    );
    await waitFor(() => {
      expect(getByText(t("trackNotFound"))).toBeDefined();
    });
  });

  test("manages track members, webhooks, and public shares backed by localDb", async () => {
    await localDb.tracks.put(track);
    await localDb.webhooks.put({
      id: "wh-1",
      track_id: "t-1",
      label: "Watch",
      token: "tok-wh",
      default_value: 1,
      default_note: "Cup",
      created_at: "2026-12-01T00:00:00.000Z",
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    });
    await localDb.shares.put({
      id: "sh-1",
      track_id: "t-1",
      label: "Blog",
      token: "tok-sh",
      range: "30d",
      timezone: "UTC-3",
      created_at: "2026-12-01T00:00:00.000Z",
      updated_at: 1000,
      deleted: 0,
      synced: 1,
    });

    const toasts: string[] = [];
    const { getByText, getByPlaceholderText, getByLabelText } = render(
      <TrackIntegrationsPage trackId="t-1" onToast={(m) => toasts.push(m)} />
    );

    await waitFor(() => {
      expect(getByText("Watch")).toBeDefined();
      expect(getByText("Blog")).toBeDefined();
    });

    // Add member
    const memberInput = getByPlaceholderText(commonT("memberPlaceholder"));
    fireEvent.change(memberInput, { target: { value: "bob" } });
    fireEvent.submit(memberInput.closest("form")!);
    await waitFor(() => {
      expect(getByText("bob")).toBeDefined();
    });

    // Delete webhook
    fireEvent.click(getByLabelText(t("deleteWebhook")));
    fireEvent.click(getByText(commonT("deleteAction")));
    await waitFor(async () => {
      expect((await localDb.webhooks.get("wh-1"))?.deleted).toBe(1);
    });

    // Delete share
    fireEvent.click(getByLabelText(t("deleteShare")));
    fireEvent.click(getByText(commonT("deleteAction")));
    await waitFor(async () => {
      expect((await localDb.shares.get("sh-1"))?.deleted).toBe(1);
      expect(toasts).toContain(t("shareDeletedToast"));
    });
  });
});
