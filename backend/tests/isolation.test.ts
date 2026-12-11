import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { dbPool } from "../src/db/pool.js";
import { EMBEDDING_DIMENSIONS } from "../src/services/embeddings.js";
import { searchChunksByVector } from "../src/services/retrieval.js";

// A vector pointing along one axis. Searching with the same vector gives a
// similarity of 1, so any chunk that comes back came back because the query
// allowed it, not because the numbers happened to be close.
function vectorAlongAxis(axis: number) {
  const values = new Array(EMBEDDING_DIMENSIONS).fill(0);
  values[axis] = 1;
  return `[${values.join(",")}]`;
}

const sharedQuestionVector = vectorAlongAxis(0);

let ownerId: string;
let otherUserId: string;

async function createUser(email: string) {
  const result = await dbPool.query<{ id: string }>(
    "INSERT INTO users (email, password_hash) VALUES ($1, 'not-a-real-hash') RETURNING id",
    [email],
  );
  return result.rows[0].id;
}

async function createDocument(
  userId: string,
  fileName: string,
  options: { isCurrentVersion?: boolean; status?: string; version?: number } = {},
) {
  const result = await dbPool.query<{ id: string }>(
    `INSERT INTO documents (user_id, file_name, stored_file_path, byte_size, version, is_current_version, status)
     VALUES ($1, $2, '/tmp/not-a-real-file.pdf', 1, $3, $4, $5) RETURNING id`,
    [
      userId,
      fileName,
      options.version ?? 1,
      options.isCurrentVersion ?? true,
      options.status ?? "ready",
    ],
  );
  return result.rows[0].id;
}

async function createChunk(documentId: string, userId: string, content: string) {
  await dbPool.query(
    `INSERT INTO document_chunks (document_id, user_id, chunk_index, page_number, content, embedding)
     VALUES ($1, $2, 0, 1, $3, $4)`,
    [documentId, userId, content, sharedQuestionVector],
  );
}

before(async () => {
  const suffix = Date.now();
  ownerId = await createUser(`owner-${suffix}@example.test`);
  otherUserId = await createUser(`other-${suffix}@example.test`);

  const ownedDocument = await createDocument(ownerId, "salary-review.pdf");
  await createChunk(ownedDocument, ownerId, "The owner's salary is 90,000 per year.");

  const supersededDocument = await createDocument(ownerId, "policy.pdf", {
    isCurrentVersion: false,
    version: 1,
  });
  await createChunk(supersededDocument, ownerId, "Old policy: refunds within 7 days.");

  const unfinishedDocument = await createDocument(ownerId, "manual.pdf", { status: "processing" });
  await createChunk(unfinishedDocument, ownerId, "Half-processed manual text.");
});

after(async () => {
  await dbPool.query("DELETE FROM users WHERE id = ANY($1)", [[ownerId, otherUserId]]);
  await dbPool.end();
});

test("the owner finds their own document", async () => {
  const chunks = await searchChunksByVector(ownerId, sharedQuestionVector);

  assert.ok(
    chunks.some((chunk) => chunk.content.includes("salary is 90,000")),
    "the owner should see their own chunk",
  );
});

test("another user finds nothing, even with an identical question", async () => {
  const chunks = await searchChunksByVector(otherUserId, sharedQuestionVector);

  assert.deepEqual(chunks, [], "no chunk from another account may ever be returned");
});

test("a superseded version is never searched", async () => {
  const chunks = await searchChunksByVector(ownerId, sharedQuestionVector);

  assert.ok(
    !chunks.some((chunk) => chunk.content.includes("Old policy")),
    "replaced versions must not answer questions",
  );
});

test("a document that is still processing is never searched", async () => {
  const chunks = await searchChunksByVector(ownerId, sharedQuestionVector);

  assert.ok(
    !chunks.some((chunk) => chunk.content.includes("Half-processed")),
    "a half-indexed document must not answer questions",
  );
});

test("a weak match is rejected rather than answered", async () => {
  const unrelatedVector = vectorAlongAxis(1);
  const chunks = await searchChunksByVector(ownerId, unrelatedVector);

  assert.deepEqual(chunks, [], "an unrelated question must return no evidence");
});
