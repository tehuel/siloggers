import type { Database } from "bun:sqlite";
import { Hono, type Context } from "hono";
import { createMiddleware } from "hono/factory";
import { createServerSync, type SyncRow, type SyncTable } from "./db.ts";

export type AuthEnv = {
  Variables: {
    user: string;
  };
};

/**
 * Resolves the authenticated user from the `Remote-User` proxy header
 * or `DEV_USER` in local development.
 */
export function getRequestUser(c: Context): string | null {
  const user = (c.req.header("Remote-User") ?? process.env.DEV_USER)?.trim();
  return user || null;
}

/**
 * Hono middleware that enforces an authenticated user (`Remote-User` or `DEV_USER`)
 * and attaches it to context (`c.get("user")`).
 */
export const requireUser = createMiddleware<AuthEnv>(async (c, next) => {
  const user = getRequestUser(c);
  if (!user) return c.json({ error: "Unauthorized" }, 401);
  c.set("user", user);
  await next();
});

/**
 * Creates a Hono router providing `/health`, `/me`, `GET /sync`, and `POST /sync`
 * for user-scoped SQLite tables. Mount under `/api` (e.g. `app.route("/api", ...)`).
 */
export function createSyncRouter(
  db: Database,
  tables: readonly SyncTable[]
): Hono<AuthEnv> {
  const syncEngine = createServerSync(db, tables);

  return new Hono<AuthEnv>()
    .get("/health", (c) => c.json({ status: "ok", time: Date.now() }))
    .get("/me", requireUser, (c) => c.json({ user: c.get("user") }))
    .get("/sync", requireUser, (c) => c.json(syncEngine.pull(c.get("user"))))
    .post("/sync", requireUser, async (c) => {
      const user = c.get("user");

      try {
        const body = (await c.req.json()) as {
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
        return c.json(syncEngine.pull(user));
      } catch (err) {
        return c.json(
          { error: err instanceof Error ? err.message : "Sync error" },
          500
        );
      }
    });
}

export interface AppServerOptions {
  db: Database;
  syncTables: readonly SyncTable[];
  webhookRouter?: Hono;
  assets?: {
    sw?: string;
    manifest?: string;
    icon?: string;
  };
}

/**
 * Creates a standard Siloggers Hono application with PWA static asset routes,
 * `/api` sync/auth endpoints, and an optional `/api/hooks` webhook router.
 */
export function createAppServer({
  db,
  syncTables,
  webhookRouter,
  assets,
}: AppServerOptions): Hono {
  const app = new Hono();

  if (assets?.sw) {
    const swPath = assets.sw;
    app.get("/sw.js", () =>
      new Response(Bun.file(swPath), {
        headers: { "Content-Type": "application/javascript; charset=utf-8" },
      })
    );
  }
  if (assets?.manifest) {
    const manifestPath = assets.manifest;
    app.get("/manifest.json", () =>
      new Response(Bun.file(manifestPath), {
        headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
      })
    );
  }
  if (assets?.icon) {
    const iconPath = assets.icon;
    app.get("/icon.svg", () =>
      new Response(Bun.file(iconPath), {
        headers: { "Content-Type": "image/svg+xml" },
      })
    );
  }

  app.route("/api", createSyncRouter(db, syncTables));
  if (webhookRouter) {
    app.route("/api/hooks", webhookRouter);
  }

  return app;
}
