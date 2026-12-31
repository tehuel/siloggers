import { describe, expect, test } from "bun:test";
import {
  createAppServer,
  createServiceWorkerScript,
  openDatabase,
} from "../src/index.ts";

function createMockSwEnv(origin: string, fetchImpl: typeof fetch) {
  const listeners = new Map<string, Array<(event: any) => void>>();
  const store = new Map<string, Response>();

  const cache = {
    async put(key: string | Request, value: Response) {
      const url = typeof key === "string" ? new URL(key, origin).href : key.url;
      store.set(url, value.clone());
    },
    async match(key: string | Request, opts?: { ignoreSearch?: boolean }) {
      const raw = typeof key === "string" ? new URL(key, origin).href : key.url;
      const target = opts?.ignoreSearch ? raw.split("?")[0]! : raw;
      for (const [k, v] of store.entries()) {
        const candidate = opts?.ignoreSearch ? k.split("?")[0]! : k;
        if (candidate === target) return v.clone();
      }
      return undefined;
    },
  };

  const caches = {
    async open() {
      return cache;
    },
    async keys() {
      return ["test-v1", "test-v2"];
    },
    async delete() {
      return true;
    },
  };

  const selfMock = {
    location: { origin },
    addEventListener(type: string, fn: (event: any) => void) {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    skipWaiting() {},
    clients: { claim() {} },
  };

  const script = createServiceWorkerScript("test-v2");
  const runner = new Function("self", "caches", "fetch", "Request", "Response", "URL", script);
  runner(selfMock, caches, fetchImpl, Request, Response, URL);

  return { listeners, store };
}

function makeBasicResponse(body: string, url: string, status = 200, redirected = false) {
  const res = new Response(body, { status });
  Object.defineProperty(res, "url", { value: url });
  Object.defineProperty(res, "type", { value: "basic" });
  Object.defineProperty(res, "redirected", { value: redirected });
  return res;
}

describe("@siloggers/core PWA assets & service worker", () => {
  test("createServiceWorkerScript generates syntactically valid plain JS", () => {
    const script = createServiceWorkerScript("sidaylog-v2");
    expect(() => new Function(script)).not.toThrow();
    expect(script).toContain('"sidaylog-v2"');
  });

  test("createAppServer serves /sw.js and JSON object /public/manifest.json", async () => {
    const db = openDatabase(":memory:");
    const app = createAppServer({
      db,
      syncTables: [],
      assets: {
        swCacheName: "demo-v2",
        manifest: { name: "Demo", start_url: "/" },
      },
    });

    const swRes = await app.request("/sw.js");
    expect(swRes.status).toBe(200);
    expect(swRes.headers.get("content-type")).toContain("application/javascript");
    expect(swRes.headers.get("cache-control")).toBe("no-cache");
    const swText = await swRes.text();
    expect(() => new Function(swText)).not.toThrow();

    const manifestRes = await app.request("/public/manifest.json");
    expect(manifestRes.status).toBe(200);
    expect(manifestRes.headers.get("content-type")).toContain(
      "application/manifest+json"
    );
    expect(await manifestRes.json()).toEqual({ name: "Demo", start_url: "/" });
  });

  test("createAppServer overrides manifest name and short_name when appName is configured", async () => {
    const db = openDatabase(":memory:");
    const app = createAppServer({
      db,
      syncTables: [],
      appName: "  Mi Auto  ",
      assets: {
        manifest: {
          name: "Sicarlog — Registro simple de vehículos",
          short_name: "Sicarlog",
          start_url: "/",
        },
      },
    });

    const manifestRes = await app.request("/public/manifest.json");
    expect(manifestRes.status).toBe(200);
    expect(await manifestRes.json()).toEqual({
      name: "Mi Auto",
      short_name: "Mi Auto",
      start_url: "/",
    });
  });

  test("createAppServer serves assets.icons under /public and precaches them in /sw.js", async () => {
    const db = openDatabase(":memory:");
    const iconPath = new URL("../../../apps/sicarlog/public/icon-192.png", import.meta.url).pathname;
    const app = createAppServer({
      db,
      syncTables: [],
      assets: {
        swCacheName: "demo-v3",
        icons: {
          "icon-192.png": iconPath,
        },
      },
    });

    const swRes = await app.request("/sw.js");
    expect(swRes.status).toBe(200);
    expect(await swRes.text()).toContain('"/public/icon-192.png"');

    const iconRes = await app.request("/public/icon-192.png");
    expect(iconRes.status).toBe(200);
    expect(iconRes.headers.get("content-type")).toBe("image/png");
    const bytes = new Uint8Array(await iconRes.arrayBuffer());
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  test("SW precaches shell and bundled assets, serves offline, and ignores auth redirects", async () => {
    const origin = "https://track.example.com";
    let mode: "online" | "offline" | "auth-redirect" = "online";

    const mockFetch = (async (input: string | URL | Request) => {
      const reqUrl =
        typeof input === "string"
          ? new URL(input, origin).href
          : input instanceof URL
            ? input.href
            : input.url;

      if (mode === "offline") {
        throw new TypeError("NetworkError");
      }
      if (mode === "auth-redirect") {
        return makeBasicResponse(
          "<html>TinyAuth Login</html>",
          "https://auth.example.com/login",
          200,
          true
        );
      }

      if (reqUrl === `${origin}/`) {
        return makeBasicResponse(
          '<html><head><link rel="stylesheet" href="/_bun/asset/app-1.css"><script src="/_bun/asset/app-1.js"></script></head></html>',
          reqUrl
        );
      }
      if (reqUrl === `${origin}/public/manifest.json`) {
        return makeBasicResponse('{"name":"Test"}', reqUrl);
      }
      if (reqUrl === `${origin}/public/icon.svg`) {
        return makeBasicResponse("<svg></svg>", reqUrl);
      }
      if (reqUrl === `${origin}/_bun/asset/app-1.js`) {
        return makeBasicResponse("console.log('ok')", reqUrl);
      }
      if (reqUrl === `${origin}/_bun/asset/app-1.css`) {
        return makeBasicResponse("body{}", reqUrl);
      }
      return makeBasicResponse("not found", reqUrl, 404);
    }) as unknown as typeof fetch;

    const { listeners, store } = createMockSwEnv(origin, mockFetch);

    // 1. Install precaches shell + discovered bundled JS/CSS
    const installWaits: Promise<unknown>[] = [];
    for (const fn of listeners.get("install") ?? []) {
      fn({ waitUntil: (p: Promise<unknown>) => installWaits.push(p) });
    }
    await Promise.all(installWaits);

    expect(store.has(`${origin}/`)).toBe(true);
    expect(store.has(`${origin}/public/manifest.json`)).toBe(true);
    expect(store.has(`${origin}/public/icon.svg`)).toBe(true);
    expect(store.has(`${origin}/_bun/asset/app-1.js`)).toBe(true);
    expect(store.has(`${origin}/_bun/asset/app-1.css`)).toBe(true);

    // 2. Offline navigation serves cached HTML without touching network
    mode = "offline";
    let offlineResPromise: Promise<Response> | null = null;
    const offlineWaits: Promise<unknown>[] = [];
    const navRequest = new Request(`${origin}/`);
    Object.defineProperty(navRequest, "mode", { value: "navigate" });
    for (const fn of listeners.get("fetch") ?? []) {
      fn({
        request: navRequest,
        respondWith: (p: Promise<Response>) => {
          offlineResPromise = p;
        },
        waitUntil: (p: Promise<unknown>) => offlineWaits.push(p),
      });
    }
    const offlineRes = await offlineResPromise!;
    await Promise.all(offlineWaits);
    expect(offlineRes.status).toBe(200);
    expect(await offlineRes.text()).toContain("/_bun/asset/app-1.js");

    // 3. Auth redirect (e.g. expired TinyAuth cookie) must NOT poison cached "/"
    mode = "auth-redirect";
    let redirectResPromise: Promise<Response> | null = null;
    const redirectWaits: Promise<unknown>[] = [];
    for (const fn of listeners.get("fetch") ?? []) {
      fn({
        request: navRequest,
        respondWith: (p: Promise<Response>) => {
          redirectResPromise = p;
        },
        waitUntil: (p: Promise<unknown>) => redirectWaits.push(p),
      });
    }
    await redirectResPromise!;
    await Promise.all(redirectWaits);
    const cachedHtml = await store.get(`${origin}/`)!.clone().text();
    expect(cachedHtml).toContain("/_bun/asset/app-1.js");
    expect(cachedHtml).not.toContain("TinyAuth Login");

    // 4. Dynamic public endpoints (/public/health, /public/shares/*) are NOT intercepted by SW
    for (const bypassUrl of [
      `${origin}/public/health`,
      `${origin}/public/shares/tok-123`,
      `${origin}/api/me`,
    ]) {
      let intercepted = false;
      const req = new Request(bypassUrl);
      for (const fn of listeners.get("fetch") ?? []) {
        fn({
          request: req,
          respondWith: () => {
            intercepted = true;
          },
          waitUntil: () => {},
        });
      }
      expect(intercepted).toBe(false);
    }
  });
});
