import Dexie, { type Table } from "dexie";
import {
  clearLocalSession,
  createSync,
  syncAuthSession,
  type SyncRecord,
} from "@siloggers/core/sync";

export interface VehicleRecord extends SyncRecord {
  name: string;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  distance_unit: string;
  volume_unit: string;
  currency: string;
}

export interface RefillRecord extends SyncRecord {
  vehicle_id: string;
  date: string;
  odometer: number;
  volume: number;
  total_cost: number;
  full_tank: number;
  notes?: string | null;
}

export interface ExpenseRecord extends SyncRecord {
  vehicle_id: string;
  date: string;
  category: string;
  amount: number;
  odometer?: number | null;
  description: string;
}

class SicarlogDatabase extends Dexie {
  vehicles!: Table<VehicleRecord, string>;
  refills!: Table<RefillRecord, string>;
  expenses!: Table<ExpenseRecord, string>;

  constructor() {
    super("sicarlog_db");
    this.version(1).stores({
      vehicles: "id, deleted, synced",
      refills: "id, vehicle_id, date, deleted, synced",
      expenses: "id, vehicle_id, date, category, deleted, synced",
    });
  }
}

export const localDb = new SicarlogDatabase();
export const syncTables = [
  localDb.vehicles,
  localDb.refills,
  localDb.expenses,
] as const;

export const syncWithServer = createSync(syncTables);
export const refreshAuthSession = () => syncAuthSession(syncTables);
export const clearSession = () => clearLocalSession(syncTables);
