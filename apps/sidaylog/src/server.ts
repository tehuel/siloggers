import { createAppServer, openDatabase } from "@siloggers/core";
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

export const app = createAppServer({
  db,
  syncTables: SIDAYLOG_SYNC_TABLES,
  webhookRouter: createSidaylogWebhookRouter(db),
  assets: {
    sw: swFile as unknown as string,
    manifest: manifestFile as unknown as string,
    icon: iconFile as unknown as string,
  },
});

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
