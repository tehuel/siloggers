import type { Database } from "bun:sqlite";
import { isValid, parseISO } from "date-fns";
import type { Hono } from "hono";
import { createWebhookRouter } from "@siloggers/core";

interface WebhookWithTrackRow {
  id: string;
  user_id: string;
  track_id: string;
  default_value: number | null;
  default_note: string | null;
  track_type: "habit" | "numeric" | "text";
}

function resolveTimestamp(raw: unknown, now: number): string | null {
  if (raw === undefined || raw === null) {
    return new Date(now).toISOString();
  }
  if (typeof raw !== "string") return null;
  const parsed = parseISO(raw);
  return isValid(parsed) ? parsed.toISOString() : null;
}

export function createSidaylogWebhookRouter(db: Database): Hono {
  const findWebhook = db.query<WebhookWithTrackRow, [string]>(`
    SELECT w.id, w.user_id, w.track_id, w.default_value, w.default_note, t.type AS track_type
    FROM webhooks w
    JOIN tracks t ON t.id = w.track_id
    WHERE w.token = ? AND w.deleted = 0 AND t.deleted = 0 AND t.user_id = w.user_id
  `);

  const insertEntry = db.query(`
    INSERT INTO entries (id, user_id, track_id, value, note, timestamp, updated_at, deleted)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0)
  `);

  return createWebhookRouter(({ token, body, c }) => {
    const webhook = findWebhook.get(token);
    if (!webhook) {
      return c.json({ error: "Webhook not found" }, 404);
    }

    const now = Date.now();
    const timestamp = resolveTimestamp(body.timestamp, now);
    if (!timestamp) {
      return c.json({ error: "Invalid timestamp" }, 400);
    }

    let note: string | null;
    if (body.note !== undefined) {
      if (body.note === null) {
        note = null;
      } else if (typeof body.note === "string") {
        note = body.note.trim() || null;
      } else {
        return c.json({ error: "Note must be a string" }, 400);
      }
    } else {
      note = webhook.default_note?.trim() || null;
    }

    let value: number | null = null;
    if (webhook.track_type === "numeric") {
      const rawValue =
        body.value !== undefined ? body.value : webhook.default_value;
      if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
        return c.json({ error: "Finite numeric value is required" }, 400);
      }
      value = rawValue;
    } else if (webhook.track_type === "text") {
      if (!note) {
        return c.json({ error: "Note is required for text tracks" }, 400);
      }
    }

    const id = crypto.randomUUID();
    insertEntry.run(id, webhook.user_id, webhook.track_id, value, note, timestamp, now);

    return c.json(
      {
        id,
        track_id: webhook.track_id,
        value,
        note,
        timestamp,
      },
      201
    );
  });
}
