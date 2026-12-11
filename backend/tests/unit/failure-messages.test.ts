import { test } from "node:test";
import assert from "node:assert/strict";
import { toUserFacingFailure } from "../../src/services/failure-messages.js";

const QUOTA_ERROR = `{"error":{"code":429,"message":"You exceeded your current quota","status":"RESOURCE_EXHAUSTED","details":[{"quotaId":"EmbedContentRequestsPerMinutePerUserPerProjectPerModel-FreeTier"}]}}`;

test("turns a quota error into an instruction the user can act on", () => {
  const message = toUserFacingFailure(new Error(QUOTA_ERROR));

  assert.ok(message.includes("rate limited"));
  assert.ok(!message.includes("quotaId"), "internal quota names must not reach the user");
  assert.ok(!message.includes("{"), "raw JSON must not reach the user");
});

test("explains a scanned PDF rather than blaming the service", () => {
  const message = toUserFacingFailure(new Error("No readable text found."));

  assert.ok(message.includes("scanned"));
});

test("falls back to a plain message for anything unrecognised", () => {
  const message = toUserFacingFailure(new Error("socket hang up on internal-host-7"));

  assert.ok(!message.includes("internal-host-7"), "internal details must not reach the user");
  assert.ok(message.length > 0);
});
