import type { Database } from "bun:sqlite";
import type { SyncTable } from "@siloggers/core";

export const SIDAYLOG_SYNC_TABLES: readonly SyncTable[] = [
  {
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
      "chart_range",
      "created_at",
    ],
    membership: {
      table: "track_members",
      resourceColumn: "track_id",
    },
  },
  {
    table: "track_members",
    columns: ["id", "track_id", "member_id", "created_at"],
    parent: { column: "track_id", table: "tracks" },
  },
  {
    table: "entries",
    columns: ["id", "track_id", "value", "note", "timestamp"],
    parent: { column: "track_id", table: "tracks" },
  },
  {
    table: "webhooks",
    columns: [
      "id",
      "track_id",
      "label",
      "token",
      "default_value",
      "default_note",
      "created_at",
    ],
    parent: { column: "track_id", table: "tracks" },
  },
  {
    table: "shares",
    columns: [
      "id",
      "track_id",
      "label",
      "token",
      "range",
      "timezone",
      "created_at",
    ],
    parent: { column: "track_id", table: "tracks" },
  },
];

export function initSidaylogSchema(db: Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tracks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'habit',
      description TEXT,
      color TEXT,
      chart_dashboard TEXT NOT NULL DEFAULT 'grid',
      chart_7d TEXT NOT NULL DEFAULT 'grid',
      chart_30d TEXT NOT NULL DEFAULT 'grid',
      chart_12m TEXT NOT NULL DEFAULT 'grid',
      chart_range TEXT NOT NULL DEFAULT '7d',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      track_id TEXT NOT NULL REFERENCES tracks(id),
      value REAL,
      note TEXT,
      timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS webhooks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      track_id TEXT NOT NULL REFERENCES tracks(id),
      label TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      default_value REAL,
      default_note TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS shares (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      track_id TEXT NOT NULL REFERENCES tracks(id),
      label TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      range TEXT NOT NULL DEFAULT '30d',
      timezone TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS track_members (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      track_id TEXT NOT NULL REFERENCES tracks(id),
      member_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_tracks_user_updated ON tracks(user_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_track_members_track ON track_members(track_id, deleted);
    CREATE INDEX IF NOT EXISTS idx_track_members_member ON track_members(member_id, deleted);
    CREATE INDEX IF NOT EXISTS idx_entries_track_timestamp ON entries(track_id, timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_entries_user_updated ON entries(user_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_webhooks_token ON webhooks(token);
    CREATE INDEX IF NOT EXISTS idx_webhooks_user_updated ON webhooks(user_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_shares_token ON shares(token);
    CREATE INDEX IF NOT EXISTS idx_shares_user_updated ON shares(user_id, updated_at);
  `);

  const trackCols = new Set(
    db
      .query<{ name: string }, []>("PRAGMA table_info(tracks)")
      .all()
      .map((c) => c.name)
  );
  if (trackCols.has("sort_order")) {
    db.exec("ALTER TABLE tracks DROP COLUMN sort_order");
  }

  const legacyShares = db
    .query<{ id: string; timezone: string }, []>(
      "SELECT id, timezone FROM shares WHERE upper(timezone) LIKE 'UTC+%' OR upper(timezone) LIKE 'UTC-%'"
    )
    .all();
  if (legacyShares.length > 0) {
    const updateShareTz = db.query("UPDATE shares SET timezone = ? WHERE id = ?");
    for (const share of legacyShares) {
      const match = /^UTC([+-])(\d{1,2})(?::?(\d{2}))?$/i.exec(
        share.timezone.trim()
      );
      if (!match) continue;
      const hours = Number(match[2]);
      const minutes = match[3] ? Number(match[3]) : 0;
      if (hours > 14 || minutes >= 60) continue;
      const normalized =
        hours === 0 && minutes === 0
          ? "UTC"
          : `${match[1]}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
      updateShareTz.run(normalized, share.id);
    }
  }
}
