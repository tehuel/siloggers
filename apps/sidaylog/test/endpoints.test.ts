import { describe, expect, test } from "bun:test";
import { openDatabase } from "@siloggers/core";
import { createSidaylogApp } from "../src/server.ts";

describe("sidaylog HTTP endpoints", () => {
  test("serves health and login redirect without authentication", async () => {
    const db = openDatabase(":memory:");
    const app = createSidaylogApp(db);

    const healthRes = await app.request("/public/health");
    expect(healthRes.status).toBe(200);
    const health = (await healthRes.json()) as { status: string; time: number };
    expect(health.status).toBe("ok");
    expect(typeof health.time).toBe("number");

    const loginRes = await app.request("/api/login");
    expect(loginRes.status).toBe(302);
    expect(loginRes.headers.get("Location")).toBe("/");
  });

  test("enforces Remote-User auth on /api/me and /api/sync", async () => {
    const db = openDatabase(":memory:");
    const app = createSidaylogApp(db);

    expect((await app.request("/api/me")).status).toBe(401);
    expect((await app.request("/api/sync")).status).toBe(401);
    expect(
      (
        await app.request("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tables: {} }),
        })
      ).status
    ).toBe(401);

    const meRes = await app.request("/api/me", {
      headers: { "Remote-User": "alice" },
    });
    expect(meRes.status).toBe(200);
    expect(await meRes.json()).toEqual({ user: "alice" });

    const syncRes = await app.request("/api/sync", {
      headers: { "Remote-User": "alice" },
    });
    expect(syncRes.status).toBe(200);
    const syncBody = (await syncRes.json()) as {
      tables: Record<string, unknown[]>;
    };
    expect(Object.keys(syncBody.tables).sort()).toEqual([
      "entries",
      "shares",
      "track_members",
      "tracks",
      "webhooks",
    ]);
  });

  test("mounts /public/hooks, /public/shares, and serves PWA assets (/public/manifest.json, /sw.js, /public/icon.svg)", async () => {
    const db = openDatabase(":memory:");
    const app = createSidaylogApp(db, { appName: "Mi Diario" });

    expect(
      (await app.request("/public/hooks/nonexistent", { method: "POST" })).status
    ).toBe(404);
    expect((await app.request("/public/shares/nonexistent")).status).toBe(404);

    const manifestRes = await app.request("/public/manifest.json");
    expect(manifestRes.status).toBe(200);
    expect(manifestRes.headers.get("Content-Type")).toContain(
      "application/manifest+json"
    );
    const manifest = (await manifestRes.json()) as {
      id: string;
      scope: string;
      name: string;
      short_name: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
    };
    expect(manifest.id).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.name).toBe("Mi Diario");
    expect(manifest.short_name).toBe("Mi Diario");
    expect(manifest.icons).toEqual([
      { src: "/public/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/public/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/public/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/public/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ]);

    const swRes = await app.request("/sw.js");
    expect(swRes.status).toBe(200);
    expect(swRes.headers.get("Content-Type")).toContain(
      "application/javascript"
    );
    const swText = await swRes.text();
    expect(swText).toContain("sidaylog-v3");
    expect(swText).toContain("/public/icon-192.png");

    const iconRes = await app.request("/public/icon.svg");
    expect(iconRes.status).toBe(200);
    expect(iconRes.headers.get("Content-Type")).toContain("image/svg+xml");
    expect(await iconRes.text()).toContain("<svg");

    for (const pngName of ["icon-192.png", "icon-512.png", "icon-maskable-512.png"]) {
      const pngRes = await app.request(`/public/${pngName}`);
      expect(pngRes.status).toBe(200);
      expect(pngRes.headers.get("Content-Type")).toBe("image/png");
      const header = new Uint8Array(await pngRes.arrayBuffer()).slice(0, 4);
      expect(Array.from(header)).toEqual([0x89, 0x50, 0x4e, 0x47]);
    }
  });
});
