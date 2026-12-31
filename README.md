# siloggers

**Simple Loggers** — a suite of lightweight, self-hostable, offline-first PWA trackers. Each app runs independently with its own SQLite database, works offline via IndexedDB, and syncs in the background when connected.

## Apps

| App | Description | Default Port | Docker Image |
| :--- | :--- | :--- | :--- |
| **sicarlog** (`apps/sicarlog`) | **Simple Car Logger** — track vehicles, fuel refills, consumption stats, and expenses. | `3001` | `ghcr.io/tehuel/sicarlog` |
| **sidaylog** (`apps/sidaylog`) | **Simple Daily Logger** — track daily habits, numeric metrics, and text notes. | `3002` | `ghcr.io/tehuel/sidaylog` |

## Self-Hosting

Each app is deployed independently as a Docker container or a standalone Linux binary (`x64` and `arm64`).

### Docker

Multi-arch images (`linux/amd64`, `linux/arm64`) are published to GitHub Container Registry tagged with `latest`, `<major>.<minor>`, and `<version>`:

```bash
docker run -d \
  --name sidaylog \
  -p 3002:3002 \
  -v sidaylog-data:/data \
  ghcr.io/tehuel/sidaylog:latest
```

*(Replace `sidaylog` / `3002` with `sicarlog` / `3001` for Simple Car Logger.)*

### Prebuilt Binaries

Download the binary for your architecture (`x64` or `arm64`) and verify it with `SHA256SUMS.txt` from [GitHub Releases](https://github.com/tehuel/siloggers/releases):

```bash
chmod +x sidaylog-linux-x64
./sidaylog-linux-x64
```

### Configuration & Authentication

Configure each app with environment variables:

- `HOST` / `PORT` — listen address (defaults to `0.0.0.0`, port `3001` for `sicarlog` or `3002` for `sidaylog`)
- `APP_NAME` — custom display name shown in the UI, page titles, and PWA manifest (defaults to `Sicarlog` or `Sidaylog`)
- `DB_PATH` — SQLite database file path (defaults to `/data/<app>.sqlite` in Docker)
- `DB_WAL` — set to `true` to enable SQLite WAL mode (enabled by default in Docker)
- `DEV_USER` — fallback username when running without a reverse proxy (leave unset in production)

**Authentication:** In production, run the app behind a reverse proxy (e.g., Authelia, Authentik, TinyAuth, Caddy, Nginx) that authenticates requests and forwards the `Remote-User` header. All data is isolated per user.

Keep `/` and `/api/*` behind proxy authentication, and bypass authentication for `/public` (`/public/manifest.json`, `/public/icon*`, `/public/hooks/*`, `/public/shares/*`, `/public/health`) so Android WebAPK installation, webhooks, public share links, and health checks work without a session cookie. For example, with Traefik labels:

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.app.rule=Host(`app.example.com`)"
  - "traefik.http.routers.app.entrypoints=web"
  - "traefik.http.routers.app.middlewares=tinyauth"

  - "traefik.http.routers.app_public.rule=Host(`app.example.com`) && PathPrefix(`/public`)"
  - "traefik.http.routers.app_public.entrypoints=web"
```

## Development

Requires [Bun](https://bun.sh). Shared backend, sync, and UI utilities live in `packages/core`.

```bash
bun install
DEV_USER=demo bun run seed
DEV_USER=demo bun run dev
```

Run tests, typechecks, or build a standalone binary/image locally:

```bash
bun run test
bun run typecheck

# Standalone binary
cd apps/sidaylog # or apps/sicarlog
bun run build
./dist/sidaylog

# Local Docker image (from repo root)
docker build -f apps/sidaylog/Dockerfile -t sidaylog .
```
