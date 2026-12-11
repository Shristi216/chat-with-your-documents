import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_ATTEMPTS, withRetry } from "../../src/services/retry.js";

const FAST = { firstDelayMs: 1 };

function networkError() {
  return new Error("fetch failed");
}

test("retries a network failure and returns the later success", async () => {
  let attempts = 0;

  const result = await withRetry(async () => {
    attempts++;
    if (attempts < 2) throw networkError();
    return "done";
  }, FAST);

  assert.equal(result, "done");
  assert.equal(attempts, 2);
});

test("does not retry a request the provider rejected as invalid", async () => {
  let attempts = 0;
  const badRequest = Object.assign(new Error("Bad request"), { status: 400 });

  await assert.rejects(
    withRetry(async () => {
      attempts++;
      throw badRequest;
    }, FAST),
  );

  assert.equal(attempts, 1);
});

test("gives up after the attempt limit", async () => {
  let attempts = 0;

  await assert.rejects(
    withRetry(async () => {
      attempts++;
      throw networkError();
    }, FAST),
  );

  assert.equal(attempts, MAX_ATTEMPTS);
});

test("waits as long as the provider asked before trying again", async () => {
  const rateLimited = Object.assign(
    new Error(`{"error":{"code":429,"details":[{"retryDelay":"2s"}]}}`),
    { status: 429 },
  );

  let attempts = 0;
  const startedAt = Date.now();

  const result = await withRetry(async () => {
    attempts++;
    if (attempts < 2) throw rateLimited;
    return "done";
  }, FAST);

  // The requested two seconds must win over the one-millisecond test backoff.
  assert.equal(result, "done");
  assert.ok(Date.now() - startedAt >= 2000, "a stated retry delay must be honoured");
});
