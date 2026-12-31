import type { Database } from "bun:sqlite";
import { createAppServer, startAppServer } from "@siloggers/core";
import { initSicarlogSchema, SICARLOG_SYNC_TABLES } from "./schema.ts";
import { createSicarlogWebhookRouter } from "./webhooks.ts";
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
      swCacheName: "sicarlog-v3",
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
    defaultPort: 3001,
    defaultName: "Sicarlog",
    dbFilename: "sicarlog.sqlite",
    indexHtml,
    createApp: createSicarlogApp,
  });
}
