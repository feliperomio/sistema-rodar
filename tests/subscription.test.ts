import assert from "node:assert/strict";
import test from "node:test";
import { canReadWithSubscription, canWriteWithSubscription } from "../lib/subscription";

test("permite escrita apenas para assinatura ativa ou trial", () => {
  assert.equal(canWriteWithSubscription("ACTIVE"), true);
  assert.equal(canWriteWithSubscription("TRIALING"), true);
  assert.equal(canWriteWithSubscription("NONE"), false);
  assert.equal(canWriteWithSubscription("PAST_DUE"), false);
});

test("permite leitura past_due apenas com flag de readonly", () => {
  const previous = process.env.ALLOW_PAST_DUE_READONLY;
  process.env.ALLOW_PAST_DUE_READONLY = "true";
  assert.equal(canReadWithSubscription("PAST_DUE"), true);
  process.env.ALLOW_PAST_DUE_READONLY = "false";
  assert.equal(canReadWithSubscription("PAST_DUE"), false);
  process.env.ALLOW_PAST_DUE_READONLY = previous;
});
