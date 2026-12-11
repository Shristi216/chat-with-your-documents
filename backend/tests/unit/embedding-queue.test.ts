import { test } from "node:test";
import assert from "node:assert/strict";
import { enqueueEmbedding } from "../../src/services/embedding-queue.js";

test("a question is served before document chunks already waiting", async () => {
  const order: string[] = [];

  const documentCalls = [1, 2, 3].map((number) =>
    enqueueEmbedding("document", async () => {
      order.push(`document-${number}`);
    }),
  );

  // Queued after all three documents, but it is someone waiting for an answer.
  const questionCall = enqueueEmbedding("question", async () => {
    order.push("question");
  });

  await Promise.all([...documentCalls, questionCall]);

  assert.equal(order[0], "document-1", "the request already running is not interrupted");
  assert.equal(order[1], "question", "the question jumps the rest of the queue");
});

test("a failed request does not stop the queue", async () => {
  const failing = enqueueEmbedding("document", async () => {
    throw new Error("provider refused");
  });

  await assert.rejects(failing);

  const result = await enqueueEmbedding("document", async () => "still working");
  assert.equal(result, "still working");
});
