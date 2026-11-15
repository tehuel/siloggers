import Dexie, { type Table } from "dexie";
import {
  clearLocalSession,
  createSync,
  syncAuthSession,
  type SyncRecord,
} from "@siloggers/core/sync";
import { defaultChartMode, type TrackType } from "./types.ts";

export interface TrackRecord extends SyncRecord {
  name: string;
  type: "habit" | "numeric" | "text";
  description?: string | null;
  color?: string | null;
  chart_dashboard: string;
  chart_7d: string;
  chart_30d: string;
  chart_12m: string;
  sort_order: number;
  created_at: string;
}

export interface EntryRecord extends SyncRecord {
  track_id: string;
  value?: number | null;
  note?: string | null;
  timestamp: string;
}

class SidaylogDatabase extends Dexie {
  tracks!: Table<TrackRecord, string>;
  entries!: Table<EntryRecord, string>;

  constructor() {
    super("sidaylog_db");
    this.version(1).stores({
      tracks: "id, sort_order, created_at, deleted, synced",
      entries: "id, track_id, timestamp, deleted, synced",
    });
  }
}

export const localDb = new SidaylogDatabase();
export const syncTables = [localDb.tracks, localDb.entries] as const;

export const syncWithServer = createSync(syncTables);
export const refreshAuthSession = () => syncAuthSession(syncTables);
export const clearSession = () => clearLocalSession(syncTables);

function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || `track-${crypto.randomUUID().slice(0, 8)}`;
}

async function generateUniqueSlug(name: string): Promise<string> {
  const baseSlug = slugify(name);
  const existing = await localDb.tracks.get(baseSlug);
  return existing
    ? `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`
    : baseSlug;
}

export interface CreateTrackInput {
  name: string;
  type: TrackType;
  description?: string | null;
  color?: string | null;
}

export async function createTrack(input: CreateTrackInput): Promise<TrackRecord> {
  const now = Date.now();
  const mode = defaultChartMode(input.type);
  const activeCount = await localDb.tracks.where("deleted").equals(0).count();
  const record: TrackRecord = {
    id: await generateUniqueSlug(input.name),
    name: input.name.trim(),
    type: input.type,
    description: input.description?.trim() || null,
    color: input.color || null,
    chart_dashboard: mode,
    chart_7d: mode,
    chart_30d: mode,
    chart_12m: mode,
    sort_order: activeCount + 1,
    created_at: new Date(now).toISOString(),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.tracks.put(record);
  void syncWithServer();
  return record;
}

export async function reorderTracks(orderedIds: string[]): Promise<void> {
  const now = Date.now();
  const activeTracks = await localDb.tracks.where("deleted").equals(0).toArray();
  const byId = new Map(activeTracks.map((track) => [track.id, track]));

  const updates: TrackRecord[] = [];
  const total = orderedIds.length;
  for (let i = 0; i < total; i++) {
    const id = orderedIds[i]!;
    const track = byId.get(id);
    const nextOrder = total - i;
    if (track && track.sort_order !== nextOrder) {
      updates.push({
        ...track,
        sort_order: nextOrder,
        updated_at: now,
        synced: 0,
      });
    }
  }

  if (updates.length > 0) {
    await localDb.tracks.bulkPut(updates);
    void syncWithServer();
  }
}

export interface UpdateTrackInput {
  name: string;
  description?: string | null;
  color?: string | null;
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
    id: crypto.randomUUID(),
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

export async function deleteTrack(id: string): Promise<void> {
  const now = Date.now();
  await localDb.transaction("rw", localDb.tracks, localDb.entries, async () => {
    const existing = await localDb.tracks.get(id);
    if (!existing || existing.deleted === 1) return;

    await localDb.tracks.put({
      ...existing,
      deleted: 1,
      updated_at: now,
      synced: 0,
    });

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
  });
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
