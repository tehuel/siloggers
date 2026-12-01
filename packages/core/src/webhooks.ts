import { Hono, type Context } from "hono";

export interface WebhookRequestContext {
  token: string;
  body: Record<string, unknown>;
  c: Context;
}

export type WebhookHandler = (
  ctx: WebhookRequestContext
) => Response | Promise<Response>;

/**
 * Generates a 32-character URL-safe base64 token (192 bits of entropy).
 * Works in both Bun and browser environments.
 */
export function generateWebhookToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function extractBearerToken(c: Context): string | null {
  const auth = c.req.header("Authorization");
  if (!auth) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(auth.trim());
  return match?.[1] ?? null;
}

async function parseOptionalJsonBody(
  c: Context
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false }> {
  const raw = await c.req.text();
  if (raw.trim() === "") {
    return { ok: true, body: {} };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { ok: false };
    }
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false };
  }
}

/**
 * Creates a Hono router that accepts webhook triggers via:
 * - `POST /:token` (primary zero-header URL for hardware buttons)
 * - `POST /` with `Authorization: Bearer <token>`
 *
 * Parses an optional JSON object body (empty body → `{}`, invalid JSON → `400`)
 * before invoking `handler`.
 */
export function createWebhookRouter(handler: WebhookHandler): Hono {
  async function dispatch(c: Context, token: string | null): Promise<Response> {
    if (!token) {
      return c.json({ error: "Missing webhook token" }, 401);
    }

    const parsed = await parseOptionalJsonBody(c);
    if (!parsed.ok) {
      return c.json({ error: "Invalid JSON body" }, 400);
    }

    return handler({ token, body: parsed.body, c });
  }

  return new Hono()
    .post("/", (c) => dispatch(c, extractBearerToken(c)))
    .post("/:token", (c) => dispatch(c, c.req.param("token")));
}
