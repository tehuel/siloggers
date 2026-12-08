import Dexie, { type Table } from "dexie";
import {
  createSync,
  generateId,
  getCachedUser,
  type SyncRecord,
} from "@siloggers/core/sync";
import { generateWebhookToken } from "@siloggers/core/webhooks";
import {
  defaultChartMode,
  type ChartMode,
  type ChartRange,
  type TrackType,
} from "./types.ts";
import { entryDedupeKey, type ParsedCsvEntry } from "./csv.ts";

export interface TrackRecord extends SyncRecord {
  name: string;
  type: "habit" | "numeric" | "text";
  description?: string | null;
  color?: string | null;
  chart_dashboard: string;
  chart_7d: string;
  chart_30d: string;
  chart_12m: string;
  chart_range: string;
  created_at: string;
}

export interface TrackMemberRecord extends SyncRecord {
  track_id: string;
  member_id: string;
  created_at: string;
}

export interface EntryRecord extends SyncRecord {
  track_id: string;
  value?: number | null;
  note?: string | null;
  timestamp: string;
}

export interface WebhookRecord extends SyncRecord {
  track_id: string;
  label: string;
  token: string;
  default_value?: number | null;
  default_note?: string | null;
  created_at: string;
}

export interface ShareRecord extends SyncRecord {
  track_id: string;
  label: string;
  token: string;
  range: ChartRange;
  timezone?: string | null;
  created_at: string;
}

class SidaylogDatabase extends Dexie {
  tracks!: Table<TrackRecord, string>;
  track_members!: Table<TrackMemberRecord, string>;
  entries!: Table<EntryRecord, string>;
  webhooks!: Table<WebhookRecord, string>;
  shares!: Table<ShareRecord, string>;

  constructor() {
    super("sidaylog_db");
    this.version(1).stores({
      tracks: "id, sort_order, created_at, deleted, synced",
      entries: "id, track_id, timestamp, deleted, synced",
    });
    this.version(2).stores({
      tracks: "id, sort_order, created_at, deleted, synced",
      entries: "id, track_id, timestamp, deleted, synced",
      webhooks: "id, track_id, deleted, synced",
    });
    this.version(3).stores({
      tracks: "id, sort_order, created_at, deleted, synced",
      entries: "id, track_id, timestamp, deleted, synced",
      webhooks: "id, track_id, deleted, synced",
      shares: "id, track_id, deleted, synced",
    });
    this.version(4).stores({
      tracks: "id, created_at, deleted, synced",
      track_members: "id, track_id, member_id, deleted, synced",
      entries: "id, track_id, timestamp, deleted, synced",
      webhooks: "id, track_id, deleted, synced",
      shares: "id, track_id, deleted, synced",
    });
  }
}

export const localDb = new SidaylogDatabase();
export const syncTables = [
  localDb.tracks,
  localDb.track_members,
  localDb.entries,
  localDb.webhooks,
  localDb.shares,
] as const;

export const syncWithServer = createSync(syncTables);

const TRACK_ORDER_KEY = "sidaylog_track_order";

export function getLocalTrackOrder(): string[] {
  try {
    const raw = localStorage.getItem(TRACK_ORDER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveLocalTrackOrder(orderedIds: readonly string[]): void {
  try {
    localStorage.setItem(TRACK_ORDER_KEY, JSON.stringify(orderedIds));
  } catch {
    // Ignore storage quota/availability errors
  }
}

export function sortTracksLocally(tracks: readonly TrackRecord[]): TrackRecord[] {
  const order = getLocalTrackOrder();
  const rank = new Map(order.map((id, idx) => [id, idx]));
  return [...tracks].sort((a, b) => {
    const ra = rank.get(a.id);
    const rb = rank.get(b.id);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return b.created_at.localeCompare(a.created_at);
  });
}

export interface CreateTrackInput {
  name: string;
  type: TrackType;
  description?: string | null;
  color?: string | null;
  chart_dashboard?: ChartMode;
}

export async function createTrack(input: CreateTrackInput): Promise<TrackRecord> {
  const now = Date.now();
  const mode = input.chart_dashboard ?? defaultChartMode(input.type);
  const record: TrackRecord = {
    id: generateId(),
    user_id: getCachedUser() ?? undefined,
    name: input.name.trim(),
    type: input.type,
    description: input.description?.trim() || null,
    color: input.color || null,
    chart_dashboard: mode,
    chart_7d: mode,
    chart_30d: mode,
    chart_12m: mode,
    chart_range: "7d",
    created_at: new Date(now).toISOString(),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.tracks.put(record);
  const currentOrder = getLocalTrackOrder();
  if (currentOrder.length > 0) {
    saveLocalTrackOrder([record.id, ...currentOrder]);
  }
  void syncWithServer();
  return record;
}

export function reorderTracks(orderedIds: string[]): void {
  saveLocalTrackOrder(orderedIds);
}

export interface UpdateTrackInput {
  name: string;
  description?: string | null;
  color?: string | null;
  chart_dashboard?: ChartMode;
}

export async function updateTrack(
  id: string,
  patch: UpdateTrackInput
): Promise<TrackRecord | null> {
  const existing = await localDb.tracks.get(id);
  if (!existing || existing.deleted === 1) return null;

  const updated: TrackRecord = {
    ...existing,
    name: patch.name.trim(),
    description: patch.description?.trim() || null,
    color: patch.color ?? null,
    chart_dashboard: patch.chart_dashboard ?? existing.chart_dashboard,
    updated_at: Date.now(),
    synced: 0,
  };
  await localDb.tracks.put(updated);
  void syncWithServer();
  return updated;
}

export type TrackChartField =
  | "chart_dashboard"
  | "chart_7d"
  | "chart_30d"
  | "chart_12m";

export async function updateTrackChartMode(
  id: string,
  field: TrackChartField,
  mode: ChartMode
): Promise<TrackRecord | null> {
  const existing = await localDb.tracks.get(id);
  if (!existing || existing.deleted === 1) return null;
  if (existing[field] === mode) return existing;

  const updated: TrackRecord = {
    ...existing,
    [field]: mode,
    updated_at: Date.now(),
    synced: 0,
  };
  await localDb.tracks.put(updated);
  void syncWithServer();
  return updated;
}

export async function updateTrackChartRange(
  id: string,
  range: ChartRange
): Promise<TrackRecord | null> {
  const existing = await localDb.tracks.get(id);
  if (!existing || existing.deleted === 1) return null;
  if (existing.chart_range === range) return existing;

  const updated: TrackRecord = {
    ...existing,
    chart_range: range,
    updated_at: Date.now(),
    synced: 0,
  };
  await localDb.tracks.put(updated);
  void syncWithServer();
  return updated;
}

export interface CreateEntryInput {
  track_id: string;
  value?: number | null;
  note?: string | null;
  timestamp?: string;
}

export async function createEntry(input: CreateEntryInput): Promise<EntryRecord> {
  const now = Date.now();
  const record: EntryRecord = {
    id: generateId(),
    user_id: getCachedUser() ?? undefined,
    track_id: input.track_id,
    value: input.value ?? null,
    note: input.note?.trim() || null,
    timestamp: input.timestamp ?? new Date(now).toISOString(),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.entries.put(record);
  void syncWithServer();
  return record;
}

export async function deleteEntry(entryId: string): Promise<void> {
  const existing = await localDb.entries.get(entryId);
  if (!existing || existing.deleted === 1) return;

  await localDb.entries.put({
    ...existing,
    deleted: 1,
    updated_at: Date.now(),
    synced: 0,
  });
  void syncWithServer();
}

export interface ImportEntriesResult {
  imported: number;
  duplicates: number;
}

export async function importTrackEntries(
  trackId: string,
  entries: readonly ParsedCsvEntry[]
): Promise<ImportEntriesResult> {
  if (entries.length === 0) return { imported: 0, duplicates: 0 };

  const now = Date.now();
  let toInsert: EntryRecord[] = [];
  let duplicates = 0;

  await localDb.transaction("rw", localDb.tracks, localDb.entries, async () => {
    const track = await localDb.tracks.get(trackId);
    if (!track || track.deleted === 1) return;

    const existing = await localDb.entries
      .where("track_id")
      .equals(trackId)
      .filter((e) => e.deleted === 0)
      .toArray();
    const seen = new Set(existing.map(entryDedupeKey));

    for (const item of entries) {
      const key = entryDedupeKey(item);
      if (seen.has(key)) {
        duplicates++;
        continue;
      }
      seen.add(key);
      toInsert.push({
        id: generateId(),
        user_id: getCachedUser() ?? undefined,
        track_id: trackId,
        value: item.value,
        note: item.note,
        timestamp: item.timestamp,
        updated_at: now,
        deleted: 0,
        synced: 0,
      });
    }

    if (toInsert.length > 0) {
      await localDb.entries.bulkPut(toInsert);
    }
  });

  if (toInsert.length > 0) {
    void syncWithServer();
  }

  return { imported: toInsert.length, duplicates };
}

export interface CreateWebhookInput {
  track_id: string;
  label: string;
  default_value?: number | null;
  default_note?: string | null;
}

export async function createWebhook(
  input: CreateWebhookInput
): Promise<WebhookRecord> {
  const now = Date.now();
  const record: WebhookRecord = {
    id: generateId(),
    user_id: getCachedUser() ?? undefined,
    track_id: input.track_id,
    label: input.label.trim(),
    token: generateWebhookToken(),
    default_value: input.default_value ?? null,
    default_note: input.default_note?.trim() || null,
    created_at: new Date(now).toISOString(),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.webhooks.put(record);
  void syncWithServer();
  return record;
}

export async function deleteWebhook(id: string): Promise<void> {
  const existing = await localDb.webhooks.get(id);
  if (!existing || existing.deleted === 1) return;

  await localDb.webhooks.put({
    ...existing,
    deleted: 1,
    updated_at: Date.now(),
    synced: 0,
  });
  void syncWithServer();
}

export interface CreateShareInput {
  track_id: string;
  label: string;
  range: ChartRange;
  timezone?: string | null;
}

export async function createShare(
  input: CreateShareInput
): Promise<ShareRecord> {
  const now = Date.now();
  const record: ShareRecord = {
    id: generateId(),
    user_id: getCachedUser() ?? undefined,
    track_id: input.track_id,
    label: input.label.trim(),
    token: generateWebhookToken(),
    range: input.range,
    timezone: input.timezone?.trim() || null,
    created_at: new Date(now).toISOString(),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.shares.put(record);
  void syncWithServer();
  return record;
}

export async function deleteShare(id: string): Promise<void> {
  const existing = await localDb.shares.get(id);
  if (!existing || existing.deleted === 1) return;

  await localDb.shares.put({
    ...existing,
    deleted: 1,
    updated_at: Date.now(),
    synced: 0,
  });
  void syncWithServer();
}

export async function addTrackMember(
  trackId: string,
  memberId: string
): Promise<TrackMemberRecord> {
  const now = Date.now();
  const trimmed = memberId.trim();
  const record: TrackMemberRecord = {
    id: generateId(),
    user_id: getCachedUser() ?? undefined,
    track_id: trackId,
    member_id: trimmed,
    created_at: new Date(now).toISOString(),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.track_members.put(record);
  void syncWithServer();
  return record;
}

export async function removeTrackMember(
  trackId: string,
  memberId: string
): Promise<void> {
  const now = Date.now();
  const matching = await localDb.track_members
    .where("track_id")
    .equals(trackId)
    .filter((m) => m.deleted === 0 && m.member_id === memberId)
    .toArray();
  if (matching.length === 0) return;

  await localDb.track_members.bulkPut(
    matching.map((m) => ({
      ...m,
      deleted: 1,
      updated_at: now,
      synced: 0,
    }))
  );
  void syncWithServer();
}

export async function deleteTrack(id: string): Promise<void> {
  const now = Date.now();
  await localDb.transaction(
    "rw",
    [
      localDb.tracks,
      localDb.track_members,
      localDb.entries,
      localDb.webhooks,
      localDb.shares,
    ],
    async () => {
      const existing = await localDb.tracks.get(id);
      if (!existing || existing.deleted === 1) return;

      await localDb.tracks.put({
        ...existing,
        deleted: 1,
        updated_at: now,
        synced: 0,
      });

      const members = await localDb.track_members
        .where("track_id")
        .equals(id)
        .filter((m) => m.deleted === 0)
        .toArray();

      if (members.length > 0) {
        await localDb.track_members.bulkPut(
          members.map((m) => ({
            ...m,
            deleted: 1,
            updated_at: now,
            synced: 0,
          }))
        );
      }

      const entries = await localDb.entries
        .where("track_id")
        .equals(id)
        .filter((e) => e.deleted === 0)
        .toArray();

      if (entries.length > 0) {
        await localDb.entries.bulkPut(
          entries.map((e) => ({
            ...e,
            deleted: 1,
            updated_at: now,
            synced: 0,
          }))
        );
      }

      const webhooks = await localDb.webhooks
        .where("track_id")
        .equals(id)
        .filter((w) => w.deleted === 0)
        .toArray();

      if (webhooks.length > 0) {
        await localDb.webhooks.bulkPut(
          webhooks.map((w) => ({
            ...w,
            deleted: 1,
            updated_at: now,
            synced: 0,
          }))
        );
      }

      const shares = await localDb.shares
        .where("track_id")
        .equals(id)
        .filter((s) => s.deleted === 0)
        .toArray();

      if (shares.length > 0) {
        await localDb.shares.bulkPut(
          shares.map((s) => ({
            ...s,
            deleted: 1,
            updated_at: now,
            synced: 0,
          }))
        );
      }
    }
  );
  void syncWithServer();
}

export interface TrackWithEntries extends TrackRecord {
  entries: EntryRecord[];
}

export async function exportAllData(): Promise<TrackWithEntries[]> {
  const [tracks, entries] = await Promise.all([
    localDb.tracks.where("deleted").equals(0).sortBy("created_at"),
    localDb.entries.where("deleted").equals(0).toArray(),
  ]);
  entries.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const entriesByTrack = new Map<string, EntryRecord[]>();
  for (const entry of entries) {
    const list = entriesByTrack.get(entry.track_id) ?? [];
    list.push(entry);
    entriesByTrack.set(entry.track_id, list);
  }

  return tracks.map((track) => ({
    ...track,
    entries: entriesByTrack.get(track.id) ?? [],
  }));
}
