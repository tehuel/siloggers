import type { Database } from "bun:sqlite";
import { createAppServer, openDatabase } from "@siloggers/core";
import { initSicarlogSchema, SICARLOG_SYNC_TABLES } from "./schema.ts";
import { createSicarlogWebhookRouter } from "./webhooks.ts";
import indexHtml from "./index.html";
import manifestFile from "../public/manifest.json";
// @ts-expect-error Bun file import attribute
import iconFile from "../public/icon.svg" with { type: "file" };

export interface SicarlogAppOptions {
  appName?: string;
}

export function createSicarlogApp(
  db: Database,
  options: SicarlogAppOptions = {}
) {
  initSicarlogSchema(db);
  return createAppServer({
    db,
    syncTables: SICARLOG_SYNC_TABLES,
    appName: options.appName,
    webhookRouter: createSicarlogWebhookRouter(db),
    assets: {
      swCacheName: "sicarlog-v2",
      manifest: manifestFile,
      icon: iconFile as unknown as string,
    },
  });
}

if (import.meta.main) {
  const PORT = Number(process.env.PORT || 3001);
  const HOST = process.env.HOST || "0.0.0.0";
  const APP_NAME = process.env.APP_NAME?.trim();
  const DISPLAY_NAME = APP_NAME || "Sicarlog";

  const db = openDatabase("sicarlog.sqlite");
  const app = createSicarlogApp(db, { appName: APP_NAME });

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
