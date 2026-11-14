import type { Database } from "bun:sqlite";
import { Hono } from "hono";
import {
  createRelationalSync,
  type SyncRow,
  type SyncTableConfig,
} from "./db.ts";

export interface SyncRouterOptions {
  db: Database;
  tables: readonly SyncTableConfig[];
}

/**
 * Creates a Hono router providing `/health`, `GET /sync`, and `POST /sync`
 * for relational SQLite tables. Mount under `/api` (e.g. `app.route("/api", ...)`).
 */
export function createSyncRouter(options: SyncRouterOptions): Hono {
  const syncEngine = createRelationalSync(options.db, options.tables);

  return new Hono()
    .get("/health", (c) =>
      c.json({ status: "ok", time: Date.now() })
    )
    .get("/sync", (c) => {
      const since = Number(c.req.query("since") || "0");
      const result = syncEngine.pull(Number.isFinite(since) ? since : 0);
      return c.json(result);
    })
    .post("/sync", async (c) => {
      try {
        const body = (await c.req.json()) as {
          tables?: Record<string, SyncRow[]>;
        };
        if (!body?.tables || typeof body.tables !== "object" || Array.isArray(body.tables)) {
          return c.json({ error: "Invalid sync payload" }, 400);
        }
        const serverTime = syncEngine.push(body.tables);
        return c.json({ ok: true, serverTime });
      } catch (err) {
        return c.json(
          { error: err instanceof Error ? err.message : "Sync error" },
          500
        );
      }
    });
}
