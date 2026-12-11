import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { dbPool } from "../src/db/pool.js";
import { runMigrations } from "../src/db/migrate.js";
import { EMBEDDING_DIMENSIONS } from "../src/services/embeddings.js";
import { searchChunks } from "../src/services/retrieval.js";
import { deleteDocument } from "../src/services/documents.js";

// A vector pointing along one axis. Searching with the same vector gives a
// similarity of 1, so any chunk that comes back came back because the query
// allowed it, not because the numbers happened to be close.
function vectorAlongAxis(axis: number) {
  const values = new Array(EMBEDDING_DIMENSIONS).fill(0);
  values[axis] = 1;
  return `[${values.join(",")}]`;
}

const sharedQuestionVector = vectorAlongAxis(0);

// A question whose words appear in no fixture chunk, so the keyword half of the
// search contributes nothing and each test measures what it says it measures.
const NEUTRAL_QUESTION = "zzqq";

function search(
  userId: string,
  questionVector = sharedQuestionVector,
  question = NEUTRAL_QUESTION,
  documentId: string | null = null,
) {
  return searchChunks(userId, questionVector, question, documentId);
}

let ownerId: string;
let otherUserId: string;
let ownedDocumentId: string;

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

async function createChunkOnVector(
  documentId: string,
  userId: string,
  content: string,
  embedding: string,
) {
  await dbPool.query(
    `INSERT INTO document_chunks (document_id, user_id, chunk_index, page_number, content, embedding)
     VALUES ($1, $2, 0, 1, $3, $4)`,
    [documentId, userId, content, embedding],
  );
}

function createChunk(documentId: string, userId: string, content: string) {
  return createChunkOnVector(documentId, userId, content, sharedQuestionVector);
}

before(async () => {
  // The test owns its schema: it runs against whatever migrations exist rather
  // than assuming someone applied them first.
  await runMigrations();

  const suffix = Date.now();
  ownerId = await createUser(`owner-${suffix}@example.test`);
  otherUserId = await createUser(`other-${suffix}@example.test`);

  ownedDocumentId = await createDocument(ownerId, "salary-review.pdf");
  await createChunk(ownedDocumentId, ownerId, "The owner's salary is 90,000 per year.");

  const supersededDocument = await createDocument(ownerId, "policy.pdf", {
    isCurrentVersion: false,
    version: 1,
  });
  await createChunk(supersededDocument, ownerId, "Old policy: refunds within 7 days.");

  const unfinishedDocument = await createDocument(ownerId, "manual.pdf", { status: "processing" });
  await createChunk(unfinishedDocument, ownerId, "Half-processed manual text.");

  // Stored on an unrelated vector, so only the keyword half of the search can
  // reach it.
  const referenceDocument = await createDocument(ownerId, "agreement.pdf");
  await createChunkOnVector(
    referenceDocument,
    ownerId,
    "Agreement number: ZX-9931-QQ.",
    vectorAlongAxis(7),
  );
});

after(async () => {
  await dbPool.query("DELETE FROM users WHERE id = ANY($1)", [[ownerId, otherUserId]]);
  await dbPool.end();
});

test("the owner finds their own document", async () => {
  const chunks = await search(ownerId);

  assert.ok(
    chunks.some((chunk: { content: string }) => chunk.content.includes("salary is 90,000")),
    "the owner should see their own chunk",
  );
});

test("another user finds nothing, even with an identical question", async () => {
  const chunks = await search(otherUserId);

  assert.deepEqual(chunks, [], "no chunk from another account may ever be returned");
});

test("a superseded version is never searched", async () => {
  const chunks = await search(ownerId);

  assert.ok(
    !chunks.some((chunk: { content: string }) => chunk.content.includes("Old policy")),
    "replaced versions must not answer questions",
  );
});

test("a document that is still processing is never searched", async () => {
  const chunks = await search(ownerId);

  assert.ok(
    !chunks.some((chunk: { content: string }) => chunk.content.includes("Half-processed")),
    "a half-indexed document must not answer questions",
  );
});

test("an exact reference is found even when the vector match is weak", async () => {
  const chunks = await search(ownerId, vectorAlongAxis(1), "ZX-9931-QQ");

  assert.ok(
    chunks.some((chunk: { content: string }) => chunk.content.includes("ZX-9931-QQ")),
    "keyword search should reach a chunk that vector search alone would miss",
  );
});

test("another user cannot reach that reference either", async () => {
  const chunks = await search(otherUserId, vectorAlongAxis(1), "ZX-9931-QQ");

  assert.deepEqual(chunks, [], "keyword search must respect the same account boundary");
});

test("restricting to one document excludes the others", async () => {
  const chunks = await search(ownerId, sharedQuestionVector, NEUTRAL_QUESTION, ownedDocumentId);

  assert.ok(chunks.length > 0, "the chosen document should still answer");
  assert.ok(
    chunks.every((chunk: { fileName: string }) => chunk.fileName === "salary-review.pdf"),
    "no other document may appear once one is chosen",
  );
});

test("deleting the newest version puts the previous one back in use", async () => {
  const fileName = `handbook-${Date.now()}.pdf`;

  const firstVersion = await createDocument(ownerId, fileName, {
    version: 1,
    isCurrentVersion: false,
  });
  await createChunk(firstVersion, ownerId, "Handbook v1: holidays are approved by your manager.");

  const secondVersion = await createDocument(ownerId, fileName, { version: 2 });
  await createChunk(secondVersion, ownerId, "Handbook v2: holidays are approved by HR.");

  await deleteDocument(ownerId, secondVersion);

  const chunks = await search(ownerId);

  assert.ok(
    chunks.some((chunk: { content: string }) => chunk.content.includes("Handbook v1")),
    "removing a version should not make the whole file unsearchable",
  );
  assert.ok(
    !chunks.some((chunk: { content: string }) => chunk.content.includes("Handbook v2")),
    "the deleted version must be gone",
  );
});

test("a weak match is rejected rather than answered", async () => {
  const chunks = await search(ownerId, vectorAlongAxis(1));

  assert.deepEqual(chunks, [], "an unrelated question must return no evidence");
});
