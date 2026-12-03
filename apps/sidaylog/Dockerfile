# syntax=docker/dockerfile:1

FROM --platform=$BUILDPLATFORM oven/bun:1 AS builder
ARG TARGETARCH
WORKDIR /app

COPY package.json bun.lock tsconfig.json ./
COPY packages/core/package.json packages/core/
COPY apps/sicarlog/package.json apps/sicarlog/
COPY apps/sidaylog/package.json apps/sidaylog/
RUN bun install --frozen-lockfile

COPY packages/core packages/core
COPY apps/sidaylog apps/sidaylog

RUN case "${TARGETARCH}" in \
      amd64) BUN_TARGET="bun-linux-x64" ;; \
      arm64) BUN_TARGET="bun-linux-arm64" ;; \
      *) echo "Unsupported TARGETARCH: ${TARGETARCH}" >&2; exit 1 ;; \
    esac && \
    bun build --compile --minify --target="${BUN_TARGET}" \
      apps/sidaylog/src/server.ts --outfile /out/sidaylog && \
    mkdir -p /data

FROM debian:bookworm-slim AS runtime
WORKDIR /data

COPY --from=builder /out/sidaylog /usr/local/bin/sidaylog
COPY --from=builder --chown=1000:1000 /data /data

ENV HOST=0.0.0.0 \
    PORT=3002 \
    DB_PATH=/data/sidaylog.sqlite \
    DB_WAL=true

EXPOSE 3002
VOLUME ["/data"]
USER 1000:1000

ENTRYPOINT ["/usr/local/bin/sidaylog"]
