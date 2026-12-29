import { join } from "node:path";
import type { Database } from "bun:sqlite";
import { addDays, format, subDays } from "date-fns";
import { createServerSync, openDatabase, type SyncRow } from "@siloggers/core";
import { initSicarlogSchema, SICARLOG_SYNC_TABLES } from "./schema.ts";

export interface SicarlogSeedSummary {
  vehicles: number;
  vehicleMembers: number;
  refills: number;
  expenses: number;
  webhooks: number;
  reminders: number;
}

function isoAtDaysAgo(now: Date, daysAgo: number, hour: number, minute = 0): string {
  const date = subDays(now, daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function dateOffset(now: Date, daysDelta: number): string {
  return format(
    daysDelta < 0 ? subDays(now, -daysDelta) : addDays(now, daysDelta),
    "yyyy-MM-dd"
  );
}

/**
 * Seeds deterministic development data for a single user in Sicarlog.
 * Uses per-user deterministic IDs so re-running is idempotent and never collides across users.
 */
export function seedSicarlog(
  db: Database,
  userId: string,
  now: Date = new Date()
): SicarlogSeedSummary {
  initSicarlogSchema(db);

  const id = (key: string) => `seed:${userId}:${key}`;
  const tokenSlug = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const token = (key: string) => `seed-${tokenSlug}-${key}`;
  const collaboratorId = userId === "colaborador" ? "invitado" : "colaborador";
  const updatedAt = now.getTime();
  const base = { updated_at: updatedAt, deleted: 0 };

  const corollaId = id("vehicle-corolla");
  const waveId = id("vehicle-wave");

  const vehicles: SyncRow[] = [
    {
      id: corollaId,
      name: "Toyota Corolla",
      consumption_unit: "L/100km",
      color: "#0d6efd",
      ...base,
    },
    {
      id: waveId,
      name: "Honda Wave 110",
      consumption_unit: "km/L",
      color: "#198754",
      ...base,
    },
  ];

  const vehicleMembers: SyncRow[] = [
    {
      id: id("member-corolla-colaborador"),
      vehicle_id: corollaId,
      member_id: collaboratorId,
      created_at: isoAtDaysAgo(now, 120, 10, 0),
      ...base,
    },
  ];

  const corollaRefills: Array<{
    daysAgo: number;
    hour: number;
    minute: number;
    odometer: number;
    volume: number;
    total_cost: number;
    full_tank: number;
    missed: number;
    fuel_type: string;
    station: string;
    latitude: number | null;
    longitude: number | null;
    notes: string | null;
  }> = [
    { daysAgo: 400, hour: 10, minute: 15, odometer: 42100, volume: 41.2, total_cost: 57680, full_tank: 1, missed: 0, fuel_type: "regular", station: "YPF", latitude: -34.6037, longitude: -58.3816, notes: "Tanque lleno inicio" },
    { daysAgo: 340, hour: 18, minute: 30, odometer: 42660, volume: 42.0, total_cost: 59220, full_tank: 1, missed: 0, fuel_type: "regular", station: "Shell", latitude: null, longitude: null, notes: null },
    { daysAgo: 280, hour: 9, minute: 45, odometer: 43240, volume: 40.5, total_cost: 58725, full_tank: 1, missed: 0, fuel_type: "premium", station: "Axion", latitude: null, longitude: null, notes: "Viaje en ruta" },
    { daysAgo: 220, hour: 14, minute: 10, odometer: 43810, volume: 43.1, total_cost: 63357, full_tank: 1, missed: 0, fuel_type: "regular", station: "YPF", latitude: null, longitude: null, notes: null },
    { daysAgo: 170, hour: 19, minute: 20, odometer: 44420, volume: 22.0, total_cost: 32560, full_tank: 0, missed: 0, fuel_type: "regular", station: "Shell", latitude: null, longitude: null, notes: "Carga parcial" },
    { daysAgo: 140, hour: 11, minute: 5, odometer: 44960, volume: 41.8, total_cost: 62282, full_tank: 1, missed: 0, fuel_type: "regular", station: "YPF", latitude: null, longitude: null, notes: null },
    { daysAgo: 105, hour: 17, minute: 40, odometer: 45650, volume: 44.0, total_cost: 66880, full_tank: 1, missed: 1, fuel_type: "premium", station: "Axion", latitude: null, longitude: null, notes: "Olvidé registrar carga previa" },
    { daysAgo: 72, hour: 8, minute: 50, odometer: 46210, volume: 39.6, total_cost: 60984, full_tank: 1, missed: 0, fuel_type: "regular", station: "YPF", latitude: -34.5885, longitude: -58.4105, notes: null },
    { daysAgo: 42, hour: 16, minute: 25, odometer: 46790, volume: 41.0, total_cost: 63550, full_tank: 1, missed: 0, fuel_type: "regular", station: "Shell", latitude: null, longitude: null, notes: null },
    { daysAgo: 22, hour: 12, minute: 0, odometer: 47350, volume: 40.2, total_cost: 63114, full_tank: 1, missed: 0, fuel_type: "premium", station: "YPF", latitude: null, longitude: null, notes: "Ruta a Rosario" },
    { daysAgo: 9, hour: 20, minute: 10, odometer: 47910, volume: 39.8, total_cost: 62884, full_tank: 1, missed: 0, fuel_type: "regular", station: "Axion", latitude: null, longitude: null, notes: null },
    { daysAgo: 2, hour: 10, minute: 30, odometer: 48450, volume: 38.9, total_cost: 62240, full_tank: 1, missed: 0, fuel_type: "regular", station: "YPF", latitude: -34.6037, longitude: -58.3816, notes: null },
  ];

  const waveRefills: Array<{
    daysAgo: number;
    hour: number;
    minute: number;
    odometer: number;
    volume: number;
    total_cost: number;
    station: string;
  }> = [
    { daysAgo: 150, hour: 9, minute: 20, odometer: 11200, volume: 3.2, total_cost: 4640, station: "YPF" },
    { daysAgo: 115, hour: 18, minute: 10, odometer: 11385, volume: 3.4, total_cost: 5032, station: "Shell" },
    { daysAgo: 80, hour: 13, minute: 45, odometer: 11570, volume: 3.1, total_cost: 4681, station: "YPF" },
    { daysAgo: 48, hour: 10, minute: 5, odometer: 11765, volume: 3.5, total_cost: 5390, station: "Axion" },
    { daysAgo: 20, hour: 17, minute: 30, odometer: 11960, volume: 3.3, total_cost: 5148, station: "Shell" },
    { daysAgo: 3, hour: 11, minute: 15, odometer: 12150, volume: 3.4, total_cost: 5372, station: "YPF" },
  ];

  const refills: SyncRow[] = [
    ...corollaRefills.map((r, idx) => ({
      id: id(`refill-corolla-${idx + 1}`),
      vehicle_id: corollaId,
      date: isoAtDaysAgo(now, r.daysAgo, r.hour, r.minute),
      odometer: r.odometer,
      volume: r.volume,
      total_cost: r.total_cost,
      full_tank: r.full_tank,
      missed: r.missed,
      fuel_type: r.fuel_type,
      station: r.station,
      latitude: r.latitude,
      longitude: r.longitude,
      notes: r.notes,
      ...base,
    })),
    ...waveRefills.map((r, idx) => ({
      id: id(`refill-wave-${idx + 1}`),
      vehicle_id: waveId,
      date: isoAtDaysAgo(now, r.daysAgo, r.hour, r.minute),
      odometer: r.odometer,
      volume: r.volume,
      total_cost: r.total_cost,
      full_tank: 1,
      missed: 0,
      fuel_type: "regular",
      station: r.station,
      latitude: null,
      longitude: null,
      notes: null,
      ...base,
    })),
  ];

  const expenseRows: Array<{
    key: string;
    vehicle_id: string;
    daysAgo: number;
    category: string;
    amount: number;
    odometer: number | null;
    description: string;
  }> = [
    { key: "corolla-1", vehicle_id: corollaId, daysAgo: 390, category: "maintenance", amount: 92000, odometer: 42200, description: "Cambio de aceite y filtros" },
    { key: "corolla-2", vehicle_id: corollaId, daysAgo: 260, category: "tax", amount: 54000, odometer: null, description: "Patente bimestral" },
    { key: "corolla-3", vehicle_id: corollaId, daysAgo: 185, category: "repair", amount: 135000, odometer: 44100, description: "Cambio de pastillas de freno" },
    { key: "corolla-4", vehicle_id: corollaId, daysAgo: 110, category: "insurance", amount: 48000, odometer: null, description: "Seguro mensual" },
    { key: "corolla-5", vehicle_id: corollaId, daysAgo: 45, category: "other", amount: 18000, odometer: null, description: "Lavadero y encerado" },
    { key: "corolla-6", vehicle_id: corollaId, daysAgo: 18, category: "insurance", amount: 51000, odometer: null, description: "Seguro mensual" },
    { key: "corolla-7", vehicle_id: corollaId, daysAgo: 5, category: "tolls", amount: 6400, odometer: null, description: "Peajes autopista" },
    { key: "corolla-8", vehicle_id: corollaId, daysAgo: 1, category: "parking", amount: 4500, odometer: null, description: "Estacionamiento centro" },
    { key: "wave-1", vehicle_id: waveId, daysAgo: 95, category: "maintenance", amount: 28000, odometer: 11450, description: "Lubricación de cadena y service" },
    { key: "wave-2", vehicle_id: waveId, daysAgo: 16, category: "insurance", amount: 14500, odometer: null, description: "Seguro mensual" },
    { key: "wave-3", vehicle_id: waveId, daysAgo: 4, category: "parking", amount: 1800, odometer: null, description: "Estacionamiento" },
  ];

  const expenses: SyncRow[] = expenseRows.map((e) => ({
    id: id(`expense-${e.key}`),
    vehicle_id: e.vehicle_id,
    date: dateOffset(now, -e.daysAgo),
    category: e.category,
    amount: e.amount,
    odometer: e.odometer,
    description: e.description,
    ...base,
  }));

  const reminders: SyncRow[] = [
    {
      id: id("reminder-vtv"),
      vehicle_id: corollaId,
      title: "VTV anual",
      due_date: dateOffset(now, -5),
      due_odometer: null,
      interval_months: 12,
      interval_distance: null,
      notes: "Turno en planta Herrera",
      completed: 0,
      ...base,
    },
    {
      id: id("reminder-oil"),
      vehicle_id: corollaId,
      title: "Cambio de aceite y filtros",
      due_date: dateOffset(now, 12),
      due_odometer: 49000,
      interval_months: 6,
      interval_distance: 10000,
      notes: "Sintético 5W30",
      completed: 0,
      ...base,
    },
    {
      id: id("reminder-moto-service"),
      vehicle_id: waveId,
      title: "Service 12.500 km",
      due_date: null,
      due_odometer: 12500,
      interval_months: null,
      interval_distance: 4000,
      notes: "Revisar frenos y transmisión",
      completed: 0,
      ...base,
    },
    {
      id: id("reminder-tires"),
      vehicle_id: corollaId,
      title: "Rotación de neumáticos",
      due_date: null,
      due_odometer: 53000,
      interval_months: null,
      interval_distance: 10000,
      notes: null,
      completed: 0,
      ...base,
    },
    {
      id: id("reminder-wipers"),
      vehicle_id: corollaId,
      title: "Cambiar escobillas limpiaparabrisas",
      due_date: dateOffset(now, -20),
      due_odometer: null,
      interval_months: null,
      interval_distance: null,
      notes: "Bosch AeroTwin",
      completed: 1,
      ...base,
    },
  ];

  const webhooks: SyncRow[] = [
    {
      id: id("webhook-peaje"),
      vehicle_id: corollaId,
      label: "Peaje rápido",
      token: token("sicarlog-peaje"),
      target: "expense",
      defaults_json: JSON.stringify({
        category: "tolls",
        amount: 1500,
        description: "Peaje autopista",
      }),
      created_at: isoAtDaysAgo(now, 60, 12, 0),
      ...base,
    },
    {
      id: id("webhook-carga"),
      vehicle_id: corollaId,
      label: "Carga YPF",
      token: token("sicarlog-carga"),
      target: "refill",
      defaults_json: JSON.stringify({
        full_tank: true,
        fuel_type: "regular",
        station: "YPF",
      }),
      created_at: isoAtDaysAgo(now, 30, 15, 0),
      ...base,
    },
  ];

  createServerSync(db, SICARLOG_SYNC_TABLES).push(userId, {
    vehicles,
    vehicle_members: vehicleMembers,
    refills,
    expenses,
    webhooks,
    reminders,
  });

  return {
    vehicles: vehicles.length,
    vehicleMembers: vehicleMembers.length,
    refills: refills.length,
    expenses: expenses.length,
    webhooks: webhooks.length,
    reminders: reminders.length,
  };
}

if (import.meta.main) {
  const userId = process.env.DEV_USER?.trim() || "demo";
  const defaultDbPath = join(import.meta.dir, "..", "sicarlog.sqlite");
  const dbPath = process.env.DB_PATH || defaultDbPath;
  const db = openDatabase(defaultDbPath);
  try {
    const counts = seedSicarlog(db, userId);
    console.log(
      `Seeded sicarlog (${dbPath}) for user "${userId}": ${counts.vehicles} vehicles, ${counts.vehicleMembers} vehicle_members, ${counts.refills} refills, ${counts.expenses} expenses, ${counts.webhooks} webhooks, ${counts.reminders} reminders.`
    );
  } finally {
    db.close();
  }
}
