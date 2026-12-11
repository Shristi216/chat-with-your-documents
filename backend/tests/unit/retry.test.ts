import { test } from "node:test";
import assert from "node:assert/strict";
import { withRetry } from "../../src/services/retry.js";

function networkError() {
  return new Error("fetch failed");
}

test("retries a network failure and returns the later success", async () => {
  let attempts = 0;

  const result = await withRetry(async () => {
    attempts++;
    if (attempts < 2) throw networkError();
    return "done";
  });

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
    }),
  );

  assert.equal(attempts, 1);
});

test("gives up after the attempt limit", async () => {
  let attempts = 0;

  await assert.rejects(
    withRetry(async () => {
      attempts++;
      throw networkError();
    }),
  );

  assert.equal(attempts, 3);
});
