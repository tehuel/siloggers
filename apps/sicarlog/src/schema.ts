import type { Database } from "bun:sqlite";
import type { SyncTable } from "@siloggers/core";

export const SICARLOG_SYNC_TABLES: readonly SyncTable[] = [
  {
    table: "vehicles",
    columns: [
      "id",
      "name",
      "make",
      "model",
      "year",
      "distance_unit",
      "volume_unit",
      "consumption_unit",
      "currency",
    ],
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
      "notes",
    ],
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
  },
];

export function initSicarlogSchema(db: Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      make TEXT,
      model TEXT,
      year INTEGER,
      distance_unit TEXT NOT NULL DEFAULT 'km',
      volume_unit TEXT NOT NULL DEFAULT 'L',
      consumption_unit TEXT NOT NULL DEFAULT 'L/100km',
      currency TEXT NOT NULL DEFAULT '$',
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

    CREATE INDEX IF NOT EXISTS idx_vehicles_user_updated ON vehicles(user_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_refills_vehicle_date ON refills(vehicle_id, date DESC);
    CREATE INDEX IF NOT EXISTS idx_refills_user_updated ON refills(user_id, updated_at);
    CREATE INDEX IF NOT EXISTS idx_expenses_vehicle_date ON expenses(vehicle_id, date DESC);
    CREATE INDEX IF NOT EXISTS idx_expenses_user_updated ON expenses(user_id, updated_at);
  `);

  const cols = db
    .query<{ name: string }, []>("PRAGMA table_info(vehicles)")
    .all();
  if (!cols.some((c) => c.name === "consumption_unit")) {
    db.exec(
      "ALTER TABLE vehicles ADD COLUMN consumption_unit TEXT NOT NULL DEFAULT 'L/100km';"
    );
  }
}
