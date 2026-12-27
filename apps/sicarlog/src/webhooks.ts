import type { Database } from "bun:sqlite";
import { isValid, parseISO } from "date-fns";
import type { Hono } from "hono";
import { createWebhookRouter } from "@siloggers/core";
import {
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  type ExpenseCategory,
  type FuelType,
} from "./types.ts";

interface WebhookWithVehicleRow {
  id: string;
  user_id: string;
  vehicle_id: string;
  target: string;
  defaults_json: string | null;
}

function parseDefaults(raw: string | null): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Ignore malformed stored defaults
  }
  return {};
}

function resolveDate(raw: unknown, now: number): string | null {
  if (raw === undefined || raw === null) {
    return new Date(now).toISOString();
  }
  if (typeof raw !== "string") return null;
  const parsed = parseISO(raw);
  return isValid(parsed) ? parsed.toISOString() : null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function parseOptionalText(
  value: unknown
): { ok: true; value: string | null } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false };
  return { ok: true, value: value.trim() || null };
}

export function createSicarlogWebhookRouter(db: Database): Hono {
  const findWebhook = db.query<WebhookWithVehicleRow, [string]>(`
    SELECT w.id, w.user_id, w.vehicle_id, w.target, w.defaults_json
    FROM webhooks w
    JOIN vehicles v ON v.id = w.vehicle_id
    WHERE w.token = ? AND w.deleted = 0 AND v.deleted = 0 AND v.user_id = w.user_id
  `);

  const insertExpense = db.query(`
    INSERT INTO expenses (id, user_id, vehicle_id, date, category, amount, odometer, description, updated_at, deleted)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);

  const insertRefill = db.query(`
    INSERT INTO refills (id, user_id, vehicle_id, date, odometer, volume, total_cost, full_tank, missed, fuel_type, station, latitude, longitude, notes, updated_at, deleted)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);

  return createWebhookRouter(({ token, body, c }) => {
    const webhook = findWebhook.get(token);
    if (!webhook) {
      return c.json({ error: "Webhook not found" }, 404);
    }

    const merged: Record<string, unknown> = {
      ...parseDefaults(webhook.defaults_json),
    };
    for (const [key, val] of Object.entries(body)) {
      if (val !== undefined) {
        merged[key] = val;
      }
    }

    const now = Date.now();
    const date = resolveDate(merged.date, now);
    if (!date) {
      return c.json({ error: "Invalid date" }, 400);
    }

    if (webhook.target === "expense") {
      const category = merged.category;
      if (
        typeof category !== "string" ||
        !EXPENSE_CATEGORIES.includes(category as ExpenseCategory)
      ) {
        return c.json({ error: "Valid expense category is required" }, 400);
      }

      if (!isFiniteNumber(merged.amount)) {
        return c.json({ error: "Finite amount is required" }, 400);
      }

      if (typeof merged.description !== "string" || !merged.description.trim()) {
        return c.json({ error: "Non-empty description is required" }, 400);
      }

      let odometer: number | null = null;
      if (merged.odometer !== undefined && merged.odometer !== null) {
        if (!isFiniteNumber(merged.odometer)) {
          return c.json({ error: "Odometer must be a finite number" }, 400);
        }
        odometer = merged.odometer;
      }

      const id = crypto.randomUUID();
      insertExpense.run(
        id,
        webhook.user_id,
        webhook.vehicle_id,
        date,
        category,
        merged.amount,
        odometer,
        merged.description.trim(),
        now
      );

      return c.json(
        { id, vehicle_id: webhook.vehicle_id, target: "expense", date },
        201
      );
    }

    if (webhook.target === "refill") {
      if (
        !isFiniteNumber(merged.odometer) ||
        !isFiniteNumber(merged.volume) ||
        !isFiniteNumber(merged.total_cost)
      ) {
        return c.json(
          { error: "Finite odometer, volume, and total_cost are required" },
          400
        );
      }

      let fullTank = 1;
      if (merged.full_tank !== undefined && merged.full_tank !== null) {
        if (typeof merged.full_tank === "boolean") {
          fullTank = merged.full_tank ? 1 : 0;
        } else if (merged.full_tank === 0 || merged.full_tank === 1) {
          fullTank = merged.full_tank;
        } else {
          return c.json({ error: "Invalid full_tank value" }, 400);
        }
      }

      let missed = 0;
      if (merged.missed !== undefined && merged.missed !== null) {
        if (typeof merged.missed === "boolean") {
          missed = merged.missed ? 1 : 0;
        } else if (merged.missed === 0 || merged.missed === 1) {
          missed = merged.missed;
        } else {
          return c.json({ error: "Invalid missed value" }, 400);
        }
      }

      let fuelType: FuelType | null = null;
      if (
        merged.fuel_type !== undefined &&
        merged.fuel_type !== null &&
        merged.fuel_type !== ""
      ) {
        if (
          typeof merged.fuel_type !== "string" ||
          !FUEL_TYPES.includes(merged.fuel_type as FuelType)
        ) {
          return c.json({ error: "Invalid fuel_type" }, 400);
        }
        fuelType = merged.fuel_type as FuelType;
      }

      const station = parseOptionalText(merged.station);
      if (!station.ok) {
        return c.json({ error: "Station must be a string" }, 400);
      }

      let latitude: number | null = null;
      let longitude: number | null = null;
      const hasLat = merged.latitude !== undefined && merged.latitude !== null;
      const hasLng = merged.longitude !== undefined && merged.longitude !== null;
      if (hasLat || hasLng) {
        if (
          !hasLat ||
          !hasLng ||
          !isFiniteNumber(merged.latitude) ||
          !isFiniteNumber(merged.longitude) ||
          merged.latitude < -90 ||
          merged.latitude > 90 ||
          merged.longitude < -180 ||
          merged.longitude > 180
        ) {
          return c.json(
            { error: "Valid latitude and longitude pair is required" },
            400
          );
        }
        latitude = merged.latitude;
        longitude = merged.longitude;
      }

      const notes = parseOptionalText(merged.notes);
      if (!notes.ok) {
        return c.json({ error: "Notes must be a string" }, 400);
      }

      const id = crypto.randomUUID();
      insertRefill.run(
        id,
        webhook.user_id,
        webhook.vehicle_id,
        date,
        merged.odometer,
        merged.volume,
        merged.total_cost,
        fullTank,
        missed,
        fuelType,
        station.value,
        latitude,
        longitude,
        notes.value,
        now
      );

      return c.json(
        { id, vehicle_id: webhook.vehicle_id, target: "refill", date },
        201
      );
    }

    return c.json({ error: "Invalid webhook target" }, 400);
  });
}
