import Dexie, { type Table } from "dexie";
import {
  clearLocalSession,
  createSync,
  syncAuthSession,
  type SyncRecord,
} from "@siloggers/core/sync";

export interface TrackRecord extends SyncRecord {
  name: string;
  type: "habit" | "numeric" | "text";
  description?: string | null;
  color?: string | null;
  chart_dashboard: string;
  chart_7d: string;
  chart_30d: string;
  chart_12m: string;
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
      tracks: "id, created_at, deleted, synced",
      entries: "id, track_id, timestamp, deleted, synced",
    });
  }
}

export const localDb = new SidaylogDatabase();
export const syncTables = [localDb.tracks, localDb.entries] as const;

export const syncWithServer = createSync(syncTables);
export const refreshAuthSession = () => syncAuthSession(syncTables);
export const clearSession = () => clearLocalSession(syncTables);
