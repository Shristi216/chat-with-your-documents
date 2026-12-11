import { test } from "node:test";
import assert from "node:assert/strict";
import { MulterError } from "multer";
import { errorHandler } from "../../src/middleware/error-handler.js";
import { AppError, ErrorCodes } from "../../src/shared/errors.js";

function fakeResponse() {
  const sent: { status?: number; body?: unknown } = {};

  return {
    sent,
    status(code: number) {
      sent.status = code;
      return this;
    },
    json(body: unknown) {
      sent.body = body;
      return this;
    },
  };
}

function handle(error: unknown) {
  const response = fakeResponse();
  // The request and next handler are unused by the error handler.
  errorHandler(error, {} as never, response as never, (() => {}) as never);
  return response.sent as { status: number; body: { error: string; code: string } };
}

test("an application error keeps its status and code", () => {
  const sent = handle(AppError.notFound(ErrorCodes.DOCUMENT_NOT_FOUND, "Document not found"));

  assert.equal(sent.status, 404);
  assert.deepEqual(sent.body, { error: "Document not found", code: ErrorCodes.DOCUMENT_NOT_FOUND });
});

test("an oversized upload is reported as a bad request, not a server error", () => {
  const sent = handle(new MulterError("LIMIT_FILE_SIZE"));

  assert.equal(sent.status, 400);
  assert.equal(sent.body.code, ErrorCodes.FILE_TOO_LARGE);
});

test("an unexpected failure never leaks its message", () => {
  const sent = handle(new Error("connect ECONNREFUSED 10.0.0.7:5432"));

  assert.equal(sent.status, 500);
  assert.equal(sent.body.code, ErrorCodes.INTERNAL_ERROR);
  assert.ok(!sent.body.error.includes("10.0.0.7"), "internal detail must not reach the client");
});
