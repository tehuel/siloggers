import type { Database } from "bun:sqlite";
import { createAppServer, startAppServer } from "@siloggers/core";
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
    sharesRouter: createSidaylogPublicRouter(db, options.now),
    assets: {
      swCacheName: "sidaylog-v2",
      manifest: manifestFile,
      icon: iconFile as unknown as string,
    },
  });
}

if (import.meta.main) {
  startAppServer({
    defaultPort: 3002,
    defaultName: "Sidaylog",
    dbFilename: "sidaylog.sqlite",
    indexHtml,
    createApp: createSidaylogApp,
  });
}
