import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createWebhookRouter, generateWebhookToken } from "../src/webhooks.ts";

describe("@siloggers/core webhooks", () => {
  test("generateWebhookToken returns 32-char URL-safe unique tokens", () => {
    const tokens = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const token = generateWebhookToken();
      expect(token).toMatch(/^[A-Za-z0-9_-]{32}$/);
      tokens.add(token);
    }
    expect(tokens.size).toBe(50);
  });

  test("extracts token from URL path and handles empty body", async () => {
    const received: Array<{ token: string; body: Record<string, unknown> }> = [];
    const app = new Hono().route(
      "/public/hooks",
      createWebhookRouter(({ token, body, c }) => {
        received.push({ token, body });
        return c.json({ ok: true, token, body }, 201);
      })
    );

    const res = await app.request("/public/hooks/abc_123-XYZ", { method: "POST" });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true, token: "abc_123-XYZ", body: {} });
    expect(received).toEqual([{ token: "abc_123-XYZ", body: {} }]);
  });

  test("extracts token from Authorization Bearer header and parses JSON body", async () => {
    const app = new Hono().route(
      "/public/hooks",
      createWebhookRouter(({ token, body, c }) =>
        c.json({ token, body }, 201)
      )
    );

    const res = await app.request("/public/hooks", {
      method: "POST",
      headers: {
        Authorization: "Bearer header_token_123",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ value: 42, note: "morning" }),
    });

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      token: "header_token_123",
      body: { value: 42, note: "morning" },
    });
  });

  test("returns 401 when POST / is called without Bearer token", async () => {
    const app = new Hono().route(
      "/public/hooks",
      createWebhookRouter(({ c }) => c.json({ ok: true }))
    );

    const missing = await app.request("/public/hooks", { method: "POST" });
    expect(missing.status).toBe(401);

    const wrongScheme = await app.request("/public/hooks", {
      method: "POST",
      headers: { Authorization: "Basic dXNlcjpwYXNz" },
    });
    expect(wrongScheme.status).toBe(401);
  });

  test("returns 400 on malformed JSON or non-object JSON body", async () => {
    const app = new Hono().route(
      "/public/hooks",
      createWebhookRouter(({ c }) => c.json({ ok: true }))
    );

    const malformed = await app.request("/public/hooks/tok1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    expect(malformed.status).toBe(400);

    const arrayBody = await app.request("/public/hooks/tok1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([1, 2, 3]),
    });
    expect(arrayBody.status).toBe(400);

    const primitiveBody = await app.request("/public/hooks/tok1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify("hello"),
    });
    expect(primitiveBody.status).toBe(400);
  });
});
