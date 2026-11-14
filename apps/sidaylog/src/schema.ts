import type { Database } from "bun:sqlite";
import type { SyncTableConfig } from "@siloggers/core";

export const SIDAYLOG_SYNC_TABLES: readonly SyncTableConfig[] = [
  {
    key: "tracks",
    table: "tracks",
    columns: [
      "id",
      "name",
      "type",
      "description",
      "color",
      "chart_dashboard",
      "chart_7d",
      "chart_30d",
      "chart_12m",
      "created_at",
    ],
  },
  {
    key: "entries",
    table: "entries",
    columns: ["id", "track_id", "value", "note", "timestamp"],
  },
];

export function initSidaylogSchema(db: Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tracks (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'habit',
      description TEXT,
      color TEXT,
      chart_dashboard TEXT NOT NULL DEFAULT 'grid',
      chart_7d TEXT NOT NULL DEFAULT 'grid',
      chart_30d TEXT NOT NULL DEFAULT 'grid',
      chart_12m TEXT NOT NULL DEFAULT 'grid',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY,
      track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
      value REAL,
      note TEXT,
      timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_tracks_updated ON tracks(updated_at);
    CREATE INDEX IF NOT EXISTS idx_entries_track_timestamp ON entries(track_id, timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_entries_updated ON entries(updated_at);
  `);
}
