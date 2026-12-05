import assert from "node:assert/strict";
import test from "node:test";
import { rateLimit } from "../lib/rate-limit";

test("bloqueia depois do limite configurado", () => {
  const key = `test:${Date.now()}:${Math.random()}`;

  assert.equal(rateLimit({ key, limit: 2, windowMs: 60_000 }).ok, true);
  assert.equal(rateLimit({ key, limit: 2, windowMs: 60_000 }).ok, true);
  assert.equal(rateLimit({ key, limit: 2, windowMs: 60_000 }).ok, false);
});
