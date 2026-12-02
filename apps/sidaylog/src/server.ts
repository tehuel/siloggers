import { Hono } from "hono";
import { createSyncRouter, openDatabase } from "@siloggers/core";
import { initSidaylogSchema, SIDAYLOG_SYNC_TABLES } from "./schema.ts";
import { createSidaylogWebhookRouter } from "./webhooks.ts";
import indexHtml from "./index.html";
// @ts-expect-error Bun file import attribute
import swFile from "../public/sw.js" with { type: "file" };
import manifestFile from "../public/manifest.json";
// @ts-expect-error Bun file import attribute
import iconFile from "../public/icon.svg" with { type: "file" };

const PORT = Number(process.env.PORT || 3002);
const HOST = process.env.HOST || "0.0.0.0";

const db = openDatabase("sidaylog.sqlite");
initSidaylogSchema(db);

export const app = new Hono()
  .get("/sw.js", () =>
    new Response(Bun.file(swFile as unknown as string), {
      headers: { "Content-Type": "application/javascript; charset=utf-8" },
    })
  )
  .get("/manifest.json", () =>
    new Response(Bun.file(manifestFile as unknown as string), {
      headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
    })
  )
  .get("/icon.svg", () =>
    new Response(Bun.file(iconFile as unknown as string), {
      headers: { "Content-Type": "image/svg+xml" },
    })
  )
  .route("/api", createSyncRouter(db, SIDAYLOG_SYNC_TABLES))
  .route("/api/hooks", createSidaylogWebhookRouter(db));

if (import.meta.main) {
  const server = Bun.serve({
    port: PORT,
    hostname: HOST,
    routes: {
      "/": indexHtml,
    },
    fetch: app.fetch,
  });

  console.log(`Sidaylog running at http://${server.hostname}:${server.port}`);
}
