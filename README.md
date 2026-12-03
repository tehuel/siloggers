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

Each app in `apps/*` is deployed independently as either a self-contained binary or a Docker container (Linux `x64` and `arm64`).

### From Prebuilt Binaries

Download the latest binary and `SHA256SUMS.txt` from [GitHub Releases](https://github.com/tehuel/siloggers/releases):

```bash
chmod +x sidaylog-linux-x64
./sidaylog-linux-x64
```

### From Docker (`ghcr.io`)

```bash
docker run -d \
  --name sidaylog \
  -p 3002:3002 \
  -v sidaylog-data:/data \
  ghcr.io/tehuel/sidaylog:latest
```

*(Replace `sidaylog` / `3002` with `sicarlog` / `3001` for Simple Car Logger.)*

### Building Locally

```bash
cd apps/sidaylog # or apps/sicarlog
bun run build
./dist/sidaylog
```

Or build a Docker image from the repository root:

```bash
docker build -f apps/sidaylog/Dockerfile -t sidaylog .
```

Configuration via environment variables:
- `PORT` / `HOST` — server listen address
- `DB_PATH` — SQLite database file path (defaults to `/data/<app>.sqlite` in Docker)
- `DB_WAL=true` — enable SQLite WAL mode (enabled by default in Docker)
- `DEV_USER` — local development fallback user (leave unset in production; authentication is provided by an external reverse proxy injecting `Remote-User`)

## Releases

Releases are unified across the monorepo (`vX.Y.Z`) and automated via [Release Please](https://github.com/googleapis/release-please) in `.github/workflows/release.yml`.

### How It Works

1. **Write Conventional Commits** on `master`:
   - `fix:` → patch bump (`1.0.0` → `1.0.1`)
   - `feat:` → minor bump (`1.0.0` → `1.1.0`)
   - `feat!:` or `BREAKING CHANGE:` footer → major bump (`1.0.0` → `2.0.0`)
   - Override the next version explicitly by adding a `Release-As: X.Y.Z` footer to a commit message.
2. **Release PR**: On every push to `master`, Release Please opens or updates a Release PR that bumps the root `package.json` version and updates `CHANGELOG.md`.
3. **Publish**: Merging the Release PR automatically:
   - Creates the `vX.Y.Z` git tag and GitHub Release.
   - Cross-compiles and attaches Linux `x64` and `arm64` binaries for `sicarlog` and `sidaylog` along with `SHA256SUMS.txt`.
   - Builds and pushes multi-arch (`linux/amd64`, `linux/arm64`) Docker images to `ghcr.io/tehuel/sicarlog` and `ghcr.io/tehuel/sidaylog` tagged with `<version>`, `<major>.<minor>`, and `latest`.

### One-Time Repository Setup

- **Allow Release PRs**: In GitHub **Settings → Actions → General → Workflow permissions**, enable **Allow GitHub Actions to create and approve pull requests**.
- **Public Docker images**: After the first release pushes to `ghcr.io`, set `sicarlog` and `sidaylog` package visibility to **Public** under your GitHub profile's **Packages** tab if you want unauthenticated `docker pull`.
