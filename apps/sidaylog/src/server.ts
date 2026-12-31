import type { Database } from "bun:sqlite";
import { createAppServer, startAppServer } from "@siloggers/core";
import { initSidaylogSchema, SIDAYLOG_SYNC_TABLES } from "./schema.ts";
import { createSidaylogPublicRouter } from "./public.ts";
import { createSidaylogWebhookRouter } from "./webhooks.ts";
import indexHtml from "./index.html";
import manifestFile from "../public/manifest.json";
// @ts-expect-error Bun file import attribute
import iconFile from "../public/icon.svg" with { type: "file" };
// @ts-expect-error Bun file import attribute
import icon192File from "../public/icon-192.png" with { type: "file" };
// @ts-expect-error Bun file import attribute
import icon512File from "../public/icon-512.png" with { type: "file" };
// @ts-expect-error Bun file import attribute
import iconMaskable512File from "../public/icon-maskable-512.png" with { type: "file" };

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
      swCacheName: "sidaylog-v3",
      manifest: manifestFile,
      icon: iconFile as unknown as string,
      icons: {
        "icon-192.png": icon192File as unknown as string,
        "icon-512.png": icon512File as unknown as string,
        "icon-maskable-512.png": iconMaskable512File as unknown as string,
      },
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
