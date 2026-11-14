import type { Database } from "bun:sqlite";
import { Hono, type Context } from "hono";
import { createServerSync, type SyncRow, type SyncTable } from "./db.ts";

/**
 * Resolves the authenticated user from the `Remote-User` proxy header
 * or `DEV_USER` in local development.
 */
export function getRequestUser(c: Context): string | null {
  const user = (c.req.header("Remote-User") ?? process.env.DEV_USER)?.trim();
  return user || null;
}

/**
 * Creates a Hono router providing `/health`, `/me`, `GET /sync`, and `POST /sync`
 * for user-scoped SQLite tables. Mount under `/api` (e.g. `app.route("/api", ...)`).
 */
export function createSyncRouter(
  db: Database,
  tables: readonly SyncTable[]
): Hono {
  const syncEngine = createServerSync(db, tables);

  return new Hono()
    .get("/health", (c) => c.json({ status: "ok", time: Date.now() }))
    .get("/me", (c) => {
      const user = getRequestUser(c);
      return user ? c.json({ user }) : c.json({ error: "Unauthorized" }, 401);
    })
    .get("/sync", (c) => {
      const user = getRequestUser(c);
      if (!user) return c.json({ error: "Unauthorized" }, 401);

      const since = Number(c.req.query("since") || "0");
      return c.json(syncEngine.pull(user, Number.isFinite(since) ? since : 0));
    })
    .post("/sync", async (c) => {
      const user = getRequestUser(c);
      if (!user) return c.json({ error: "Unauthorized" }, 401);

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
          syncEngine.push(user, body.tables);
        }
        const since = Number(body?.since || 0);
        return c.json(syncEngine.pull(user, Number.isFinite(since) ? since : 0));
      } catch (err) {
        return c.json(
          { error: err instanceof Error ? err.message : "Sync error" },
          500
        );
      }
    });
}
