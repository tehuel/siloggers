import type { Database } from "bun:sqlite";
import { Hono, type Context } from "hono";
import { createMiddleware } from "hono/factory";
import { createServerSync, openDatabase, type SyncRow, type SyncTable } from "./db.ts";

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
    .get("/login", (c) => c.redirect("/"))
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
  appName?: string;
  webhookRouter?: Hono;
  sharesRouter?: Hono;
  assets?: {
    sw?: string;
    swCacheName?: string;
    manifest?: string | Record<string, unknown>;
    icon?: string;
    icons?: Record<string, string>;
  };
}

/**
 * Generates a plain-JavaScript offline-first Service Worker using stale-while-revalidate
 * for same-origin static assets and precaching the app shell (including bundled assets).
 * Ignores redirects and cross-origin responses so reverse-proxy auth flows (e.g. TinyAuth)
 * never poison the offline cache.
 */
export function createServiceWorkerScript(
  cacheName: string,
  extraPrecacheUrls: readonly string[] = []
): string {
  const precacheUrls = [
    "/",
    "/public/manifest.json",
    "/public/icon.svg",
    ...extraPrecacheUrls,
  ];
  return `const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${JSON.stringify(precacheUrls)};

function isCacheableResponse(response) {
  if (!response || !response.ok || response.redirected) return false;
  if (response.type !== "basic") return false;
  try {
    return new URL(response.url).origin === self.location.origin;
  } catch {
    return false;
  }
}

async function fetchAndCache(cache, request, cacheKey = request) {
  const response = await fetch(request);
  if (isCacheableResponse(response)) {
    await cache.put(cacheKey, response.clone());
  }
  return response;
}

async function precacheAppShell(cache) {
  await Promise.all(
    PRECACHE_URLS.map((url) => {
      const fullUrl = new URL(url, self.location.origin).href;
      return fetchAndCache(
        cache,
        new Request(fullUrl, { cache: "reload" }),
        fullUrl
      ).catch(() => {});
    })
  );

  const indexRes = await cache.match("/");
  if (!indexRes) return;

  const html = await indexRes.text();
  const assetUrls = new Set();
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
    try {
      const url = new URL(match[1], self.location.origin);
      if (
        url.origin === self.location.origin &&
        !url.pathname.startsWith("/api/") &&
        !url.pathname.startsWith("/public/shares/") &&
        url.pathname !== "/public/health" &&
        !PRECACHE_URLS.includes(url.pathname)
      ) {
        assetUrls.add(url.href);
      }
    } catch {
      // Ignore malformed URLs in HTML attributes
    }
  }

  await Promise.all(
    Array.from(assetUrls, (url) =>
      fetchAndCache(cache, new Request(url), url).catch(() => {})
    )
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => precacheAppShell(cache))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/public/shares/") ||
    url.pathname === "/public/health"
  ) {
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const isNavigate = request.mode === "navigate";
      const cacheKey = isNavigate ? "/" : request;
      const cached = await cache.match(cacheKey, { ignoreSearch: true });

      const networkUpdate = fetchAndCache(cache, request, cacheKey).catch(
        () => null
      );

      if (cached) {
        event.waitUntil(networkUpdate);
        return cached;
      }

      const networkResponse = await networkUpdate;
      if (networkResponse) return networkResponse;

      if (isNavigate) {
        const fallback = await cache.match("/");
        if (fallback) return fallback;
      }

      return Response.error();
    })()
  );
});
`;
}

/**
 * Creates a standard Siloggers Hono application with auth-gated `/api` sync/auth
 * endpoints and unauthenticated/token-authenticated resources under `/public`
 * (PWA assets, health check, webhooks, and read-only share links).
 */
export function createAppServer({
  db,
  syncTables,
  appName,
  webhookRouter,
  sharesRouter,
  assets,
}: AppServerOptions): Hono {
  const app = new Hono();
  const resolvedAppName = (appName ?? process.env.APP_NAME)?.trim();

  const iconEntries = Object.entries(assets?.icons ?? {});

  if (assets?.swCacheName) {
    const extraPrecacheUrls = iconEntries.map(([name]) => `/public/${name}`);
    const swScript = createServiceWorkerScript(
      assets.swCacheName,
      extraPrecacheUrls
    );
    app.get("/sw.js", () =>
      new Response(swScript, {
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      })
    );
  } else if (assets?.sw) {
    const swPath = assets.sw;
    app.get("/sw.js", () =>
      new Response(Bun.file(swPath), {
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      })
    );
  }
  if (assets?.manifest) {
    const manifest = assets.manifest;
    const manifestBody =
      typeof manifest === "string"
        ? null
        : JSON.stringify(
            resolvedAppName
              ? { ...manifest, name: resolvedAppName, short_name: resolvedAppName }
              : manifest
          );
    app.get("/public/manifest.json", () =>
      new Response(manifestBody ?? Bun.file(manifest as string), {
        headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
      })
    );
  }
  if (assets?.icon) {
    const iconPath = assets.icon;
    app.get("/public/icon.svg", () =>
      new Response(Bun.file(iconPath), {
        headers: { "Content-Type": "image/svg+xml" },
      })
    );
  }
  for (const [filename, filePath] of iconEntries) {
    const contentType = filename.endsWith(".svg")
      ? "image/svg+xml"
      : "image/png";
    app.get(`/public/${filename}`, () =>
      new Response(Bun.file(filePath), {
        headers: { "Content-Type": contentType },
      })
    );
  }

  app.get("/public/health", (c) => c.json({ status: "ok", time: Date.now() }));
  app.route("/api", createSyncRouter(db, syncTables));
  if (webhookRouter) {
    app.route("/public/hooks", webhookRouter);
  }
  if (sharesRouter) {
    app.route("/public/shares", sharesRouter);
  }

  return app;
}

export interface StartAppServerOptions {
  defaultPort: number;
  defaultName: string;
  dbFilename: string;
  indexHtml: Bun.HTMLBundle;
  createApp: (db: Database, options: { appName?: string }) => Hono;
}

/**
 * Boots a standalone Siloggers HTTP server with env-configured `PORT`, `HOST`,
 * and `APP_NAME`, serving the bundled HTML shell at `/` and handling graceful `SIGTERM`.
 */
export function startAppServer({
  defaultPort,
  defaultName,
  dbFilename,
  indexHtml,
  createApp,
}: StartAppServerOptions) {
  const port = Number(process.env.PORT || defaultPort);
  const hostname = process.env.HOST || "0.0.0.0";
  const appName = process.env.APP_NAME?.trim();
  const displayName = appName || defaultName;

  const db = openDatabase(dbFilename);
  const app = createApp(db, { appName });

  const server = Bun.serve({
    port,
    hostname,
    routes: {
      "/": indexHtml,
    },
    fetch: app.fetch,
  });

  process.once("SIGTERM", async () => {
    console.log(`Received SIGTERM; shutting down ${displayName}.`);
    await server.stop(true);
    db.close();
    process.exit(0);
  });

  console.log(`${displayName} running at http://${server.hostname}:${server.port}`);
  return { server, db };
}
