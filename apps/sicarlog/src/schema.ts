import type { Database } from "bun:sqlite";
import type { SyncTableConfig } from "@siloggers/core";

export const SICARLOG_SYNC_TABLES: readonly SyncTableConfig[] = [
  {
    key: "vehicles",
    table: "vehicles",
    columns: [
      "id",
      "name",
      "make",
      "model",
      "year",
      "distance_unit",
      "volume_unit",
      "currency",
    ],
  },
  {
    key: "refills",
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
    key: "expenses",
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
      name TEXT NOT NULL,
      make TEXT,
      model TEXT,
      year INTEGER,
      distance_unit TEXT NOT NULL DEFAULT 'km',
      volume_unit TEXT NOT NULL DEFAULT 'L',
      currency TEXT NOT NULL DEFAULT '$',
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS refills (
      id TEXT PRIMARY KEY,
      vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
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
      vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      odometer REAL,
      description TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_vehicles_updated ON vehicles(updated_at);
    CREATE INDEX IF NOT EXISTS idx_refills_vehicle_date ON refills(vehicle_id, date DESC);
    CREATE INDEX IF NOT EXISTS idx_refills_updated ON refills(updated_at);
    CREATE INDEX IF NOT EXISTS idx_expenses_vehicle_date ON expenses(vehicle_id, date DESC);
    CREATE INDEX IF NOT EXISTS idx_expenses_updated ON expenses(updated_at);
  `);
}
