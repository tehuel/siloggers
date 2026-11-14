import type { Database } from "bun:sqlite";
import { Hono } from "hono";
import { createServerSync, type SyncRow, type SyncTable } from "./db.ts";

/**
 * Creates a Hono router providing `/health`, `GET /sync`, and `POST /sync`
 * for SQLite tables. Mount under `/api` (e.g. `app.route("/api", ...)`).
 */
export function createSyncRouter(
  db: Database,
  tables: readonly SyncTable[]
): Hono {
  const syncEngine = createServerSync(db, tables);

  return new Hono()
    .get("/health", (c) => c.json({ status: "ok", time: Date.now() }))
    .get("/sync", (c) => {
      const since = Number(c.req.query("since") || "0");
      return c.json(syncEngine.pull(Number.isFinite(since) ? since : 0));
    })
    .post("/sync", async (c) => {
      try {
        const body = (await c.req.json()) as {
          since?: number;
          tables?: Record<string, SyncRow[]>;
        };
        if (
          body?.tables !== undefined &&
          (typeof body.tables !== "object" ||
            Array.isArray(body.tables) ||
            body.tables === null)
        ) {
          return c.json({ error: "Invalid sync payload" }, 400);
        }
        if (body?.tables) {
          syncEngine.push(body.tables);
        }
        const since = Number(body?.since || 0);
        return c.json(syncEngine.pull(Number.isFinite(since) ? since : 0));
      } catch (err) {
        return c.json(
          { error: err instanceof Error ? err.message : "Sync error" },
          500
        );
      }
    });
}
