import type { Database } from "bun:sqlite";
import type { SyncTable } from "@siloggers/core";

export const SICARLOG_SYNC_TABLES: readonly SyncTable[] = [
  {
    table: "vehicles",
    columns: ["id", "name", "consumption_unit", "color"],
    membership: {
      table: "vehicle_members",
      resourceColumn: "vehicle_id",
    },
  },
  {
    table: "vehicle_members",
    columns: ["id", "vehicle_id", "member_id", "created_at"],
    parent: { column: "vehicle_id", table: "vehicles" },
  },
  {
    table: "refills",
    columns: [
      "id",
      "vehicle_id",
      "date",
      "odometer",
      "volume",
      "total_cost",
      "full_tank",
      "missed",
      "fuel_type",
      "station",
      "latitude",
      "longitude",
      "notes",
    ],
    parent: { column: "vehicle_id", table: "vehicles" },
  },
  {
    table: "expenses",
    columns: [
      "id",
      "vehicle_id",
      "date",
      "category",
      "amount",
      "odometer",
      "description",
    ],
    parent: { column: "vehicle_id", table: "vehicles" },
  },
  {
    table: "webhooks",
    columns: [
      "id",
      "vehicle_id",
      "label",
      "token",
      "target",
      "defaults_json",
      "created_at",
    ],
    parent: { column: "vehicle_id", table: "vehicles" },
  },
  {
    table: "reminders",
    columns: [
      "id",
      "vehicle_id",
      "title",
      "due_date",
      "due_odometer",
      "interval_months",
      "interval_distance",
      "notes",
      "completed",
    ],
    parent: { column: "vehicle_id", table: "vehicles" },
  },
];

export function initSicarlogSchema(db: Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      consumption_unit TEXT NOT NULL DEFAULT 'L/100km',
      color TEXT,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS refills (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
      date TEXT NOT NULL,
      odometer REAL NOT NULL,
      volume REAL NOT NULL,
      total_cost REAL NOT NULL,
      full_tank INTEGER NOT NULL DEFAULT 1,
      missed INTEGER DEFAULT 0,
      fuel_type TEXT,
      station TEXT,
      latitude REAL,
      longitude REAL,
      notes TEXT,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
      date TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      odometer REAL,
      description TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS webhooks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
      label TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      target TEXT NOT NULL,
      defaults_json TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS vehicle_members (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
      member_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
      title TEXT NOT NULL,
      due_date TEXT,
      due_odometer REAL,
      interval_months INTEGER,
      interval_distance REAL,
      notes TEXT,
      completed INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_vehicles_user_updated ON vehicles(user_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_vehicle_members_vehicle ON vehicle_members(vehicle_id, deleted);
    CREATE INDEX IF NOT EXISTS idx_vehicle_members_member ON vehicle_members(member_id, deleted);
    CREATE INDEX IF NOT EXISTS idx_refills_vehicle_date ON refills(vehicle_id, date DESC);
    CREATE INDEX IF NOT EXISTS idx_refills_user_updated ON refills(user_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_expenses_vehicle_date ON expenses(vehicle_id, date DESC);
    CREATE INDEX IF NOT EXISTS idx_expenses_user_updated ON expenses(user_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_webhooks_token ON webhooks(token);
    CREATE INDEX IF NOT EXISTS idx_webhooks_user_updated ON webhooks(user_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_reminders_vehicle ON reminders(vehicle_id, deleted);
    CREATE INDEX IF NOT EXISTS idx_reminders_user_updated ON reminders(user_id, updated_at);
  `);

  const refillCols = new Set(
    db
      .query<{ name: string }, []>("PRAGMA table_info(refills)")
      .all()
      .map((c) => c.name)
  );
  if (!refillCols.has("missed")) {
    db.exec("ALTER TABLE refills ADD COLUMN missed INTEGER DEFAULT 0");
  }
  if (!refillCols.has("latitude")) {
    db.exec("ALTER TABLE refills ADD COLUMN latitude REAL");
  }
  if (!refillCols.has("longitude")) {
    db.exec("ALTER TABLE refills ADD COLUMN longitude REAL");
  }
}
