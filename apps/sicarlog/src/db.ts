import Dexie, { type Table } from "dexie";
import { createSync, type SyncRecord } from "@siloggers/core/sync";
import type {
  ConsumptionUnit,
  DistanceUnit,
  ExpenseCategory,
  VolumeUnit,
} from "./types.ts";

export interface VehicleRecord extends SyncRecord {
  name: string;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  distance_unit: DistanceUnit;
  volume_unit: VolumeUnit;
  consumption_unit: ConsumptionUnit;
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
  category: ExpenseCategory;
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

export interface SaveVehicleInput {
  name: string;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  distance_unit?: DistanceUnit;
  volume_unit?: VolumeUnit;
  consumption_unit?: ConsumptionUnit;
  currency?: string;
}

export async function saveVehicle(
  input: SaveVehicleInput,
  existingId?: string
): Promise<VehicleRecord> {
  const now = Date.now();
  const existing = existingId ? await localDb.vehicles.get(existingId) : undefined;
  const record: VehicleRecord = {
    id: existingId || crypto.randomUUID(),
    name: input.name.trim(),
    make: input.make?.trim() || null,
    model: input.model?.trim() || null,
    year: input.year ?? null,
    distance_unit: existing
      ? existing.distance_unit
      : (input.distance_unit ?? "km"),
    volume_unit: existing
      ? existing.volume_unit
      : (input.volume_unit ?? "L"),
    consumption_unit: existing
      ? existing.consumption_unit
      : (input.consumption_unit ?? "L/100km"),
    currency: existing
      ? existing.currency
      : (input.currency?.trim() || "$"),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.vehicles.put(record);
  void syncWithServer();
  return record;
}

export async function deleteVehicle(id: string): Promise<void> {
  const now = Date.now();
  await localDb.transaction(
    "rw",
    localDb.vehicles,
    localDb.refills,
    localDb.expenses,
    async () => {
      const existing = await localDb.vehicles.get(id);
      if (!existing || existing.deleted === 1) return;

      await localDb.vehicles.put({
        ...existing,
        deleted: 1,
        updated_at: now,
        synced: 0,
      });

      const [refills, expenses] = await Promise.all([
        localDb.refills
          .where("vehicle_id")
          .equals(id)
          .filter((r) => r.deleted === 0)
          .toArray(),
        localDb.expenses
          .where("vehicle_id")
          .equals(id)
          .filter((e) => e.deleted === 0)
          .toArray(),
      ]);

      if (refills.length > 0) {
        await localDb.refills.bulkPut(
          refills.map((r) => ({
            ...r,
            deleted: 1,
            updated_at: now,
            synced: 0,
          }))
        );
      }

      if (expenses.length > 0) {
        await localDb.expenses.bulkPut(
          expenses.map((e) => ({
            ...e,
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

export interface SaveRefillInput {
  vehicle_id: string;
  date: string;
  odometer: number;
  volume: number;
  total_cost: number;
  full_tank: boolean;
  notes?: string | null;
}

export async function saveRefill(
  input: SaveRefillInput,
  existingId?: string
): Promise<RefillRecord> {
  const now = Date.now();
  const record: RefillRecord = {
    id: existingId || crypto.randomUUID(),
    vehicle_id: input.vehicle_id,
    date: input.date,
    odometer: input.odometer,
    volume: input.volume,
    total_cost: input.total_cost,
    full_tank: input.full_tank ? 1 : 0,
    notes: input.notes?.trim() || null,
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.refills.put(record);
  void syncWithServer();
  return record;
}

export async function deleteRefill(id: string): Promise<void> {
  const existing = await localDb.refills.get(id);
  if (!existing || existing.deleted === 1) return;

  await localDb.refills.put({
    ...existing,
    deleted: 1,
    updated_at: Date.now(),
    synced: 0,
  });
  void syncWithServer();
}

export interface SaveExpenseInput {
  vehicle_id: string;
  date: string;
  category: ExpenseCategory;
  amount: number;
  odometer?: number | null;
  description: string;
}

export async function saveExpense(
  input: SaveExpenseInput,
  existingId?: string
): Promise<ExpenseRecord> {
  const now = Date.now();
  const record: ExpenseRecord = {
    id: existingId || crypto.randomUUID(),
    vehicle_id: input.vehicle_id,
    date: input.date,
    category: input.category,
    amount: input.amount,
    odometer: input.odometer ?? null,
    description: input.description.trim(),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.expenses.put(record);
  void syncWithServer();
  return record;
}

export async function deleteExpense(id: string): Promise<void> {
  const existing = await localDb.expenses.get(id);
  if (!existing || existing.deleted === 1) return;

  await localDb.expenses.put({
    ...existing,
    deleted: 1,
    updated_at: Date.now(),
    synced: 0,
  });
  void syncWithServer();
}

export interface VehicleWithHistory extends VehicleRecord {
  refills: RefillRecord[];
  expenses: ExpenseRecord[];
}

export async function exportAllData(): Promise<VehicleWithHistory[]> {
  const [vehicles, refills, expenses] = await Promise.all([
    localDb.vehicles.where("deleted").equals(0).toArray(),
    localDb.refills.where("deleted").equals(0).toArray(),
    localDb.expenses.where("deleted").equals(0).toArray(),
  ]);

  vehicles.sort((a, b) => a.name.localeCompare(b.name));
  refills.sort(
    (a, b) => b.odometer - a.odometer || b.date.localeCompare(a.date)
  );
  expenses.sort((a, b) => b.date.localeCompare(a.date));

  const refillsByVehicle = new Map<string, RefillRecord[]>();
  for (const refill of refills) {
    const list = refillsByVehicle.get(refill.vehicle_id) ?? [];
    list.push(refill);
    refillsByVehicle.set(refill.vehicle_id, list);
  }

  const expensesByVehicle = new Map<string, ExpenseRecord[]>();
  for (const expense of expenses) {
    const list = expensesByVehicle.get(expense.vehicle_id) ?? [];
    list.push(expense);
    expensesByVehicle.set(expense.vehicle_id, list);
  }

  return vehicles.map((vehicle) => ({
    ...vehicle,
    refills: refillsByVehicle.get(vehicle.id) ?? [],
    expenses: expensesByVehicle.get(vehicle.id) ?? [],
  }));
}
