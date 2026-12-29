import { join } from "node:path";
import type { Database } from "bun:sqlite";
import { subDays } from "date-fns";
import { createServerSync, openDatabase, type SyncRow } from "@siloggers/core";
import { initSidaylogSchema, SIDAYLOG_SYNC_TABLES } from "./schema.ts";

export interface SidaylogSeedSummary {
  tracks: number;
  trackMembers: number;
  entries: number;
  webhooks: number;
  shares: number;
}

function isoAtDaysAgo(now: Date, daysAgo: number, hour: number, minute = 0): string {
  const date = subDays(now, daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

/**
 * Seeds deterministic development data for a single user in Sidaylog.
 * Uses per-user deterministic IDs so re-running is idempotent and never collides across users.
 */
export function seedSidaylog(
  db: Database,
  userId: string,
  now: Date = new Date()
): SidaylogSeedSummary {
  initSidaylogSchema(db);

  const id = (key: string) => `seed:${userId}:${key}`;
  const tokenSlug = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const token = (key: string) => `seed-${tokenSlug}-${key}`;
  const collaboratorId = userId === "colaborador" ? "invitado" : "colaborador";
  const updatedAt = now.getTime();
  const createdAt = isoAtDaysAgo(now, 420, 8, 0);
  const base = { updated_at: updatedAt, deleted: 0 };

  const ejercicioId = id("track-ejercicio");
  const leerId = id("track-leer");
  const aguaId = id("track-agua");
  const pesoId = id("track-peso");
  const diarioId = id("track-diario");

  const tracks: SyncRow[] = [
    {
      id: ejercicioId,
      name: "Ejercicio",
      type: "habit",
      description: "Entrenamiento o caminata",
      color: "#198754",
      chart_dashboard: "grid",
      chart_7d: "grid",
      chart_30d: "grid",
      chart_12m: "grid",
      chart_range: "30d",
      created_at: createdAt,
      ...base,
    },
    {
      id: leerId,
      name: "Leer",
      type: "habit",
      description: "Lectura diaria",
      color: "#6f42c1",
      chart_dashboard: "grid",
      chart_7d: "grid",
      chart_30d: "grid",
      chart_12m: "grid",
      chart_range: "7d",
      created_at: createdAt,
      ...base,
    },
    {
      id: aguaId,
      name: "Agua (L)",
      type: "numeric",
      description: "Litros de agua por día",
      color: "#0dcaf0",
      chart_dashboard: "bars",
      chart_7d: "bars",
      chart_30d: "bars",
      chart_12m: "bars",
      chart_range: "7d",
      created_at: createdAt,
      ...base,
    },
    {
      id: pesoId,
      name: "Peso (kg)",
      type: "numeric",
      description: "Control en ayunas",
      color: "#0d6efd",
      chart_dashboard: "line",
      chart_7d: "line",
      chart_30d: "line",
      chart_12m: "line",
      chart_range: "30d",
      created_at: createdAt,
      ...base,
    },
    {
      id: diarioId,
      name: "Diario",
      type: "text",
      description: "Notas breves del día",
      color: "#fd7e14",
      chart_dashboard: "grid",
      chart_7d: "grid",
      chart_30d: "grid",
      chart_12m: "grid",
      chart_range: "30d",
      created_at: createdAt,
      ...base,
    },
  ];

  const ejercicioDays: Array<[number, string | null]> = [
    [405, "Caminata larga"],
    [350, "Gimnasio"],
    [310, null],
    [275, "Corrí 5 km"],
    [240, "Bici"],
    [210, null],
    [182, "Gimnasio"],
    [155, "Corrí 6 km"],
    [130, null],
    [112, "Bici"],
    [95, "Gimnasio"],
    [80, null],
    [68, "Corrí 5 km"],
    [56, "Gimnasio"],
    [47, null],
    [39, "Bici"],
    [32, "Gimnasio"],
    [27, "Corrí 5 km"],
    [24, null],
    [22, "Gimnasio"],
    [19, "Bici"],
    [17, null],
    [15, "Corrí 7 km"],
    [13, "Gimnasio"],
    [11, null],
    [9, "Bici"],
    [8, "Gimnasio"],
    [6, "Corrí 5 km"],
    [5, null],
    [4, "Gimnasio"],
    [3, "Caminata 40 min"],
    [2, "Bici"],
    [1, "Gimnasio"],
    [0, "Corrí 5 km"],
  ];

  const leerDays: Array<[number, string | null]> = [
    [398, "Novela corta"],
    [330, null],
    [265, "Capítulo 3"],
    [200, null],
    [145, "Ensayo"],
    [105, null],
    [75, "Capítulo 5"],
    [52, null],
    [40, "30 páginas"],
    [31, null],
    [26, "Antes de dormir"],
    [23, null],
    [20, "Capítulo 8"],
    [18, null],
    [15, "25 min"],
    [12, null],
    [10, "Capítulo 10"],
    [8, null],
    [6, "Artículo técnico"],
    [5, null],
    [4, "35 páginas"],
    [3, null],
    [2, "Capítulo 12"],
    [1, "Antes de dormir"],
    [0, "20 min"],
  ];

  const aguaPoints: Array<[number, number, number, string | null]> = [
    [402, 11, 1.8, null],
    [320, 14, 2.0, null],
    [250, 16, 1.5, null],
    [180, 12, 2.2, null],
    [120, 15, 1.9, null],
    [85, 18, 2.1, null],
    [58, 13, 1.7, null],
    [42, 17, 2.3, null],
    [28, 12, 2.0, null],
    [25, 19, 1.5, null],
    [22, 10, 1.8, null],
    [20, 16, 2.2, null],
    [18, 14, 1.9, null],
    [16, 11, 2.1, null],
    [14, 18, 2.4, null],
    [12, 13, 1.6, null],
    [10, 15, 2.0, null],
    [8, 12, 2.3, null],
    [6, 10, 1.0, "Mañana"],
    [6, 19, 1.2, "Tarde"],
    [5, 14, 2.1, null],
    [4, 11, 1.8, null],
    [3, 16, 2.5, null],
    [2, 9, 0.8, "Desayuno"],
    [2, 17, 1.4, "Después de bici"],
    [1, 12, 1.0, null],
    [1, 20, 1.1, null],
    [0, 9, 0.7, "Al despertar"],
    [0, 13, 0.9, "Almuerzo"],
  ];

  const pesoPoints: Array<[number, number, string | null]> = [
    [400, 76.8, "Inicio de registro"],
    [350, 76.6, null],
    [300, 76.5, null],
    [250, 76.2, null],
    [205, 76.3, null],
    [165, 76.0, null],
    [130, 75.8, null],
    [100, 75.9, null],
    [78, 75.6, null],
    [58, 75.5, null],
    [42, 75.4, null],
    [28, 75.2, "En ayunas"],
    [23, 75.3, null],
    [19, 75.1, null],
    [15, 75.0, null],
    [11, 74.9, null],
    [7, 74.8, null],
    [4, 74.8, null],
    [2, 74.7, null],
    [0, 74.6, "En ayunas"],
  ];

  const diarioNotes: Array<[number, string]> = [
    [395, "Primer registro en el diario"],
    [270, "Fin de semana tranquilo con amigos"],
    [175, "Cerré un proyecto pendiente en el trabajo"],
    [100, "Arranqué la rutina de correr temprano"],
    [60, "Buen día, mucha energía"],
    [35, "Organicé pendientes del mes"],
    [21, "Salí a caminar 30 minutos"],
    [14, "Almuerzo en familia"],
    [7, "Dormí bien y rendí mejor"],
    [4, "Avancé con la lectura pendiente"],
    [2, "Paseo en bici por el parque"],
    [0, "Buen arranque de semana"],
  ];

  const entries: SyncRow[] = [
    ...ejercicioDays.map(([daysAgo, note], idx) => ({
      id: id(`entry-ejercicio-${idx + 1}`),
      track_id: ejercicioId,
      value: null,
      note,
      timestamp: isoAtDaysAgo(now, daysAgo, 18, idx % 2 === 0 ? 0 : 30),
      ...base,
    })),
    ...leerDays.map(([daysAgo, note], idx) => ({
      id: id(`entry-leer-${idx + 1}`),
      track_id: leerId,
      value: null,
      note,
      timestamp: isoAtDaysAgo(now, daysAgo, 22, 15),
      ...base,
    })),
    ...aguaPoints.map(([daysAgo, hour, value, note], idx) => ({
      id: id(`entry-agua-${idx + 1}`),
      track_id: aguaId,
      value,
      note,
      timestamp: isoAtDaysAgo(now, daysAgo, hour, 0),
      ...base,
    })),
    ...pesoPoints.map(([daysAgo, value, note], idx) => ({
      id: id(`entry-peso-${idx + 1}`),
      track_id: pesoId,
      value,
      note,
      timestamp: isoAtDaysAgo(now, daysAgo, 8, 0),
      ...base,
    })),
    ...diarioNotes.map(([daysAgo, note], idx) => ({
      id: id(`entry-diario-${idx + 1}`),
      track_id: diarioId,
      value: null,
      note,
      timestamp: isoAtDaysAgo(now, daysAgo, 21, 30),
      ...base,
    })),
  ];

  const trackMembers: SyncRow[] = [
    {
      id: id("member-ejercicio-colaborador"),
      track_id: ejercicioId,
      member_id: collaboratorId,
      created_at: isoAtDaysAgo(now, 120, 10, 0),
      ...base,
    },
    {
      id: id("member-agua-colaborador"),
      track_id: aguaId,
      member_id: collaboratorId,
      created_at: isoAtDaysAgo(now, 90, 10, 0),
      ...base,
    },
  ];

  const webhooks: SyncRow[] = [
    {
      id: id("webhook-ejercicio"),
      track_id: ejercicioId,
      label: "Botón gimnasio",
      token: token("sidaylog-ejercicio"),
      default_value: null,
      default_note: "Entrenamiento completado",
      created_at: isoAtDaysAgo(now, 60, 12, 0),
      ...base,
    },
    {
      id: id("webhook-agua"),
      track_id: aguaId,
      label: "Vaso de agua (0.5 L)",
      token: token("sidaylog-agua"),
      default_value: 0.5,
      default_note: null,
      created_at: isoAtDaysAgo(now, 30, 15, 0),
      ...base,
    },
  ];

  const shares: SyncRow[] = [
    {
      id: id("share-ejercicio"),
      track_id: ejercicioId,
      label: "Progreso 30 días",
      token: token("sidaylog-share-ejercicio"),
      range: "30d",
      timezone: "America/Argentina/Buenos_Aires",
      created_at: isoAtDaysAgo(now, 45, 9, 0),
      ...base,
    },
    {
      id: id("share-agua"),
      track_id: aguaId,
      label: "Hidratación semanal",
      token: token("sidaylog-share-agua"),
      range: "7d",
      timezone: "America/Argentina/Buenos_Aires",
      created_at: isoAtDaysAgo(now, 15, 9, 0),
      ...base,
    },
  ];

  createServerSync(db, SIDAYLOG_SYNC_TABLES).push(userId, {
    tracks,
    track_members: trackMembers,
    entries,
    webhooks,
    shares,
  });

  return {
    tracks: tracks.length,
    trackMembers: trackMembers.length,
    entries: entries.length,
    webhooks: webhooks.length,
    shares: shares.length,
  };
}

if (import.meta.main) {
  const userId = process.env.DEV_USER?.trim() || "demo";
  const defaultDbPath = join(import.meta.dir, "..", "sidaylog.sqlite");
  const dbPath = process.env.DB_PATH || defaultDbPath;
  const db = openDatabase(defaultDbPath);
  try {
    const counts = seedSidaylog(db, userId);
    console.log(
      `Seeded sidaylog (${dbPath}) for user "${userId}": ${counts.tracks} tracks, ${counts.trackMembers} track_members, ${counts.entries} entries, ${counts.webhooks} webhooks, ${counts.shares} shares.`
    );
  } finally {
    db.close();
  }
}
