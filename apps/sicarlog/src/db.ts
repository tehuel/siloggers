import Dexie, { type Table } from "dexie";
import {
  createSync,
  generateId,
  getCachedUser,
  type SyncRecord,
} from "@siloggers/core/sync";
import { generateWebhookToken } from "@siloggers/core/webhooks";
import {
  expenseDedupeKey,
  refillDedupeKey,
  type ParsedCsvExpense,
  type ParsedCsvRefill,
} from "./csv.ts";
import type {
  ConsumptionUnit,
  ExpenseCategory,
  FuelType,
} from "./types.ts";

export interface VehicleRecord extends SyncRecord {
  name: string;
  consumption_unit: ConsumptionUnit;
  color?: string | null;
}

export interface VehicleMemberRecord extends SyncRecord {
  vehicle_id: string;
  member_id: string;
  created_at: string;
}

export interface RefillRecord extends SyncRecord {
  vehicle_id: string;
  date: string;
  odometer: number;
  volume: number;
  total_cost: number;
  full_tank: number;
  missed?: number;
  fuel_type?: FuelType | null;
  station?: string | null;
  latitude?: number | null;
  longitude?: number | null;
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

export type WebhookTarget = "expense" | "refill";

export interface WebhookRecord extends SyncRecord {
  vehicle_id: string;
  label: string;
  token: string;
  target: WebhookTarget;
  defaults_json?: string | null;
  created_at: string;
}

class SicarlogDatabase extends Dexie {
  vehicles!: Table<VehicleRecord, string>;
  vehicle_members!: Table<VehicleMemberRecord, string>;
  refills!: Table<RefillRecord, string>;
  expenses!: Table<ExpenseRecord, string>;
  webhooks!: Table<WebhookRecord, string>;

  constructor() {
    super("sicarlog_db");
    this.version(1).stores({
      vehicles: "id, deleted, synced",
      refills: "id, vehicle_id, date, deleted, synced",
      expenses: "id, vehicle_id, date, category, deleted, synced",
    });
    this.version(2).stores({
      vehicles: "id, deleted, synced",
      refills: "id, vehicle_id, date, deleted, synced",
      expenses: "id, vehicle_id, date, category, deleted, synced",
      webhooks: "id, vehicle_id, deleted, synced",
    });
    this.version(3).stores({
      vehicles: "id, deleted, synced",
      vehicle_members: "id, vehicle_id, member_id, deleted, synced",
      refills: "id, vehicle_id, date, deleted, synced",
      expenses: "id, vehicle_id, date, category, deleted, synced",
      webhooks: "id, vehicle_id, deleted, synced",
    });
  }
}

export const localDb = new SicarlogDatabase();
export const syncTables = [
  localDb.vehicles,
  localDb.vehicle_members,
  localDb.refills,
  localDb.expenses,
  localDb.webhooks,
] as const;

export const syncWithServer = createSync(syncTables);

export interface SaveVehicleInput {
  name: string;
  consumption_unit?: ConsumptionUnit;
  color?: string | null;
}

export async function saveVehicle(
  input: SaveVehicleInput,
  existingId?: string
): Promise<VehicleRecord> {
  const now = Date.now();
  const existing = existingId
    ? await localDb.vehicles.get(existingId)
    : undefined;
  const record: VehicleRecord = {
    id: existingId || generateId(),
    user_id: existing?.user_id ?? getCachedUser() ?? undefined,
    name: input.name.trim(),
    consumption_unit: existing
      ? existing.consumption_unit
      : (input.consumption_unit ?? "L/100km"),
    color:
      input.color === undefined
        ? (existing?.color ?? null)
        : (input.color || null),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.vehicles.put(record);
  void syncWithServer();
  return record;
}

export async function addVehicleMember(
  vehicleId: string,
  memberId: string
): Promise<VehicleMemberRecord> {
  const now = Date.now();
  const record: VehicleMemberRecord = {
    id: generateId(),
    user_id: getCachedUser() ?? undefined,
    vehicle_id: vehicleId,
    member_id: memberId.trim(),
    created_at: new Date(now).toISOString(),
    updated_at: now,
    deleted: 0,
    synced: 0,
  };
  await localDb.vehicle_members.put(record);
  void syncWithServer();
  return record;
}

export async function removeVehicleMember(
  vehicleId: string,
  memberId: string
): Promise<void> {
  const now = Date.now();
  const matching = await localDb.vehicle_members
    .where("vehicle_id")
    .equals(vehicleId)
    .filter((m) => m.deleted === 0 && m.member_id === memberId)
    .toArray();
  if (matching.length === 0) return;

  await localDb.vehicle_members.bulkPut(
    matching.map((m) => ({
      ...m,
      deleted: 1,
      updated_at: now,
      synced: 0,
    }))
  );
  void syncWithServer();
}

export async function deleteVehicle(id: string): Promise<void> {
  const now = Date.now();
  await localDb.transaction(
    "rw",
    [
      localDb.vehicles,
      localDb.vehicle_members,
      localDb.refills,
      localDb.expenses,
      localDb.webhooks,
    ],
    async () => {
      const existing = await localDb.vehicles.get(id);
      if (!existing || existing.deleted === 1) return;

      await localDb.vehicles.put({
        ...existing,
        deleted: 1,
        updated_at: now,
        synced: 0,
      });

      const [members, refills, expenses, webhooks] = await Promise.all([
        localDb.vehicle_members
          .where("vehicle_id")
          .equals(id)
          .filter((m) => m.deleted === 0)
          .toArray(),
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
        localDb.webhooks
          .where("vehicle_id")
          .equals(id)
          .filter((w) => w.deleted === 0)
          .toArray(),
      ]);

      if (members.length > 0) {
        await localDb.vehicle_members.bulkPut(
          members.map((m) => ({
            ...m,
            deleted: 1,
            updated_at: now,
            synced: 0,
          }))
        );
      }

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
    }
  );
  void syncWithServer();
}

export interface CreateWebhookInput {
  vehicle_id: string;
  label: string;
  target: WebhookTarget;
  defaults?: Record<string, unknown> | null;
}

export async function createWebhook(
  input: CreateWebhookInput
): Promise<WebhookRecord> {
  const now = Date.now();
  const hasDefaults =
    input.defaults && Object.keys(input.defaults).length > 0;
  const record: WebhookRecord = {
    id: generateId(),
    user_id: getCachedUser() ?? undefined,
    vehicle_id: input.vehicle_id,
    label: input.label.trim(),
    token: generateWebhookToken(),
    target: input.target,
    defaults_json: hasDefaults ? JSON.stringify(input.defaults) : null,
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

export interface SaveRefillInput {
  vehicle_id: string;
  date: string;
  odometer: number;
  volume: number;
  total_cost: number;
  full_tank: boolean;
  missed?: boolean;
  fuel_type?: FuelType | null;
  station?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
}

export async function saveRefill(
  input: SaveRefillInput,
  existingId?: string
): Promise<RefillRecord> {
  const now = Date.now();
  const existing = existingId
    ? await localDb.refills.get(existingId)
    : undefined;
  const record: RefillRecord = {
    id: existingId || generateId(),
    user_id: existing?.user_id ?? getCachedUser() ?? undefined,
    vehicle_id: input.vehicle_id,
    date: input.date,
    odometer: input.odometer,
    volume: input.volume,
    total_cost: input.total_cost,
    full_tank: input.full_tank ? 1 : 0,
    missed: input.missed ? 1 : 0,
    fuel_type: input.fuel_type || null,
    station: input.station?.trim() || null,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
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
  const existing = existingId
    ? await localDb.expenses.get(existingId)
    : undefined;
  const record: ExpenseRecord = {
    id: existingId || generateId(),
    user_id: existing?.user_id ?? getCachedUser() ?? undefined,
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

export interface ImportResult {
  imported: number;
  duplicates: number;
}

export async function importRefills(
  vehicleId: string,
  entries: readonly ParsedCsvRefill[]
): Promise<ImportResult> {
  if (entries.length === 0) return { imported: 0, duplicates: 0 };

  const now = Date.now();
  const toInsert: RefillRecord[] = [];
  let duplicates = 0;

  await localDb.transaction("rw", localDb.vehicles, localDb.refills, async () => {
    const vehicle = await localDb.vehicles.get(vehicleId);
    if (!vehicle || vehicle.deleted === 1) return;

    const existing = await localDb.refills
      .where("vehicle_id")
      .equals(vehicleId)
      .filter((r) => r.deleted === 0)
      .toArray();
    const seen = new Set(existing.map(refillDedupeKey));

    for (const item of entries) {
      const key = refillDedupeKey(item);
      if (seen.has(key)) {
        duplicates++;
        continue;
      }
      seen.add(key);
      toInsert.push({
        id: generateId(),
        user_id: getCachedUser() ?? undefined,
        vehicle_id: vehicleId,
        date: item.date,
        odometer: item.odometer,
        volume: item.volume,
        total_cost: item.total_cost,
        full_tank: item.full_tank,
        missed: item.missed,
        fuel_type: item.fuel_type,
        station: item.station,
        latitude: item.latitude,
        longitude: item.longitude,
        notes: item.notes,
        updated_at: now,
        deleted: 0,
        synced: 0,
      });
    }

    if (toInsert.length > 0) {
      await localDb.refills.bulkPut(toInsert);
    }
  });

  if (toInsert.length > 0) {
    void syncWithServer();
  }

  return { imported: toInsert.length, duplicates };
}

export async function importExpenses(
  vehicleId: string,
  entries: readonly ParsedCsvExpense[]
): Promise<ImportResult> {
  if (entries.length === 0) return { imported: 0, duplicates: 0 };

  const now = Date.now();
  const toInsert: ExpenseRecord[] = [];
  let duplicates = 0;

  await localDb.transaction("rw", localDb.vehicles, localDb.expenses, async () => {
    const vehicle = await localDb.vehicles.get(vehicleId);
    if (!vehicle || vehicle.deleted === 1) return;

    const existing = await localDb.expenses
      .where("vehicle_id")
      .equals(vehicleId)
      .filter((e) => e.deleted === 0)
      .toArray();
    const seen = new Set(existing.map(expenseDedupeKey));

    for (const item of entries) {
      const key = expenseDedupeKey(item);
      if (seen.has(key)) {
        duplicates++;
        continue;
      }
      seen.add(key);
      toInsert.push({
        id: generateId(),
        user_id: getCachedUser() ?? undefined,
        vehicle_id: vehicleId,
        date: item.date,
        category: item.category,
        amount: item.amount,
        odometer: item.odometer,
        description: item.description,
        updated_at: now,
        deleted: 0,
        synced: 0,
      });
    }

    if (toInsert.length > 0) {
      await localDb.expenses.bulkPut(toInsert);
    }
  });

  if (toInsert.length > 0) {
    void syncWithServer();
  }

  return { imported: toInsert.length, duplicates };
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
