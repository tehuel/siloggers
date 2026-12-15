# siloggers

**Simple Loggers** — self-hostable, offline-first PWA trackers with independent SQLite backends.

## Apps

| App | Description | Port | Image |
| :--- | :--- | :--- | :--- |
| `sicarlog` | Vehicles, fuel refills, and expenses | `3001` | `ghcr.io/tehuel/sicarlog` |
| `sidaylog` | Daily habits, metrics, and notes | `3002` | `ghcr.io/tehuel/sidaylog` |

## Self-Hosting

Run any app with Docker (`linux/amd64`, `linux/arm64`):

```bash
docker run -d --name sidaylog -p 3002:3002 -v sidaylog-data:/data ghcr.io/tehuel/sidaylog:latest
```

Prebuilt Linux binaries (`x64`, `arm64`) are also available in [GitHub Releases](https://github.com/tehuel/siloggers/releases).

### Configuration

- `HOST` / `PORT` — listen address (defaults: `0.0.0.0`, `3001` / `3002`)
- `APP_NAME` — custom display name (defaults: `Sicarlog` / `Sidaylog`)
- `DB_PATH` — SQLite path (Docker default: `/data/<app>.sqlite`)
- `DB_WAL` — set `true` for SQLite WAL mode (enabled in Docker)
- `DEV_USER` — fallback user without a reverse proxy (unset in production)

In production, put the app behind a reverse proxy (Authelia, Authentik, Caddy, Nginx) that injects the `Remote-User` header. Data is isolated per user.

## Development

Requires [Bun](https://bun.sh).

```bash
bun install
DEV_USER=demo bun run dev
bun run test
bun run typecheck
```
