import type { Database } from "bun:sqlite";
import { createAppServer, openDatabase } from "@siloggers/core";
import { initSidaylogSchema, SIDAYLOG_SYNC_TABLES } from "./schema.ts";
import { createSidaylogPublicRouter } from "./public.ts";
import { createSidaylogWebhookRouter } from "./webhooks.ts";
import indexHtml from "./index.html";
import manifestFile from "../public/manifest.json";
// @ts-expect-error Bun file import attribute
import iconFile from "../public/icon.svg" with { type: "file" };

export interface SidaylogAppOptions {
  appName?: string;
  now?: () => Date;
}

export function createSidaylogApp(
  db: Database,
  options: SidaylogAppOptions = {}
) {
  initSidaylogSchema(db);
  return createAppServer({
    db,
    syncTables: SIDAYLOG_SYNC_TABLES,
    appName: options.appName,
    webhookRouter: createSidaylogWebhookRouter(db),
    publicRouter: createSidaylogPublicRouter(db, options.now),
    assets: {
      swCacheName: "sidaylog-v2",
      manifest: manifestFile,
      icon: iconFile as unknown as string,
    },
  });
}

if (import.meta.main) {
  const PORT = Number(process.env.PORT || 3002);
  const HOST = process.env.HOST || "0.0.0.0";
  const APP_NAME = process.env.APP_NAME?.trim();
  const DISPLAY_NAME = APP_NAME || "Sidaylog";

  const db = openDatabase("sidaylog.sqlite");
  const app = createSidaylogApp(db, { appName: APP_NAME });

  const server = Bun.serve({
    port: PORT,
    hostname: HOST,
    routes: {
      "/": indexHtml,
    },
    fetch: app.fetch,
  });

  process.once("SIGTERM", async () => {
    console.log(`Received SIGTERM; shutting down ${DISPLAY_NAME}.`);
    await server.stop(true);
    db.close();
    process.exit(0);
  });

  console.log(`${DISPLAY_NAME} running at http://${server.hostname}:${server.port}`);
}
