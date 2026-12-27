import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { localDb, type TrackRecord } from "../db.ts";
import { t } from "../i18n/index.ts";
import { TrackCard } from "./TrackCard.tsx";

function makeTrack(overrides: Partial<TrackRecord> = {}): TrackRecord {
  return {
    id: "t-1",
    name: "Water",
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
    ...overrides,
  };
}

afterEach(async () => {
  await localDb.entries.clear();
});

describe("TrackCard", () => {
  test("logs a habit entry on button click and shows toast", async () => {
    const toasts: string[] = [];
    const track = makeTrack({
      id: "t-habit",
      name: "Meditate",
      type: "habit",
      description: "10 min daily",
      color: "#198754",
    });

    const { getByText, getByTitle } = render(
      <TrackCard track={track} isShared={true} onToast={(m) => toasts.push(m)} />
    );

    expect(getByText("Meditate").closest("a")?.getAttribute("href")).toBe(
      "#/tracks/t-habit"
    );
    expect(getByText("10 min daily")).toBeDefined();
    expect(getByTitle(t("sharedBadge"))).toBeDefined();

    fireEvent.click(getByText(t("completeAction")));

    await waitFor(async () => {
      const entries = await localDb.entries.where("track_id").equals("t-habit").toArray();
      expect(entries).toHaveLength(1);
    });
    expect(toasts).toEqual([t("entryLoggedToast", "Meditate")]);
  });

  test("logs a numeric entry via form and resets input", async () => {
    const toasts: string[] = [];
    const track = makeTrack({ id: "t-num", name: "Weight", type: "numeric" });

    const { getByLabelText } = render(
      <TrackCard track={track} onToast={(m) => toasts.push(m)} />
    );

    const input = getByLabelText(t("valueLabel")) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "74.5" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(async () => {
      const entries = await localDb.entries.where("track_id").equals("t-num").toArray();
      expect(entries).toHaveLength(1);
      expect(entries[0]?.value).toBe(74.5);
    });
    expect(input.value).toBe("");
    expect(toasts).toEqual([t("entryLoggedToast", "Weight")]);
  });

  test("logs a text entry via form and trims note", async () => {
    const toasts: string[] = [];
    const track = makeTrack({ id: "t-text", name: "Journal", type: "text" });

    const { getByLabelText } = render(
      <TrackCard track={track} onToast={(m) => toasts.push(m)} />
    );

    const input = getByLabelText(t("noteLabel")) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "  Great day  " } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(async () => {
      const entries = await localDb.entries.where("track_id").equals("t-text").toArray();
      expect(entries).toHaveLength(1);
      expect(entries[0]?.note).toBe("Great day");
    });
    expect(input.value).toBe("");
    expect(toasts).toEqual([t("entryLoggedToast", "Journal")]);
  });
});
