# siloggers

**Simple Loggers** — a monorepo of separated, self-hostable, offline-first PWA trackers built with Bun, Hono, SQLite (`bun:sqlite`), Dexie.js, React 19, and Bootstrap 5.

## Projects

| Path | Description | Default Port |
| :--- | :--- | :--- |
| `packages/core` | Shared `@siloggers/core` package: SQLite helpers, multi-table LWW sync (server + Dexie client), Hono sync/auth routes, i18n, hooks, and UI components. | — |
| `apps/sicarlog` | **Simple Car Logger** — track vehicles, fuel refills, consumption stats, and expenses. | `3001` |
| `apps/sidaylog` | **Simple Daily Logger** — track daily habits, numeric metrics, and text notes. | `3002` |

## Development

```bash
bun install
DEV_USER=demo bun run dev
```

Run tests and typechecks across the workspace:

```bash
bun run test
bun run typecheck
```

## Self-Hosting

Each app in `apps/*` is deployed independently and compiles into a single executable:

```bash
cd apps/sidaylog # or apps/sicarlog
bun run build
./dist/sidaylog
```

Configuration via environment variables:
- `PORT` / `HOST` — server listen address
- `DB_PATH` — SQLite database file path
- `DB_WAL=true` — enable SQLite WAL mode
- `DEV_USER` — local development fallback user (leave unset in production; authentication is provided by an external reverse proxy injecting `Remote-User`)
