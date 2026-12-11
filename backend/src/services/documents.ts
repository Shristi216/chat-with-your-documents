import fs from "node:fs/promises";
import path from "node:path";
import { dbPool } from "../db/pool.js";
import { extractPdfPages } from "./pdf.js";
import { chunkPages } from "./chunking.js";
import { embedDocumentChunks, toVectorLiteral } from "./embeddings.js";
import { deleteExchangesCitingDocument } from "./chat-history.js";
import { toUserFacingFailure } from "./failure-messages.js";
import { logger } from "../shared/logger.js";

export const UPLOADS_DIRECTORY = path.resolve("uploads");

export type DocumentRow = {
  id: string;
  file_name: string;
  byte_size: string;
  page_count: number | null;
  chunks_total: number | null;
  chunks_done: number;
  version: number;
  is_current_version: boolean;
  status: string;
  failure_reason: string | null;
  created_at: string;
};

export async function listDocuments(userId: string) {
  const result = await dbPool.query<DocumentRow>(
    `SELECT id, file_name, byte_size, page_count, version, is_current_version,
            status, failure_reason, chunks_total, chunks_done, created_at
     FROM documents
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId],
  );
  return result.rows;
}

// A re-upload of the same file name becomes a new version. Older versions stay
// in the list for history but are marked so that search ignores them.
export async function createDocument(userId: string, fileName: string, storedFilePath: string, byteSize: number) {
  const client = await dbPool.connect();
  try {
    await client.query("BEGIN");

    const previous = await client.query<{ max_version: number | null }>(
      "SELECT max(version) AS max_version FROM documents WHERE user_id = $1 AND file_name = $2",
      [userId, fileName],
    );
    const nextVersion = (previous.rows[0].max_version ?? 0) + 1;

    await client.query(
      "UPDATE documents SET is_current_version = false WHERE user_id = $1 AND file_name = $2",
      [userId, fileName],
    );

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO documents (user_id, file_name, stored_file_path, byte_size, version)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [userId, fileName, storedFilePath, byteSize, nextVersion],
    );

    await client.query("COMMIT");
    return inserted.rows[0].id;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function processDocument(documentId: string, userId: string, storedFilePath: string) {
  try {
    const fileBytes = await fs.readFile(storedFilePath);
    const pages = await extractPdfPages(fileBytes);
    const chunks = chunkPages(pages);

    if (chunks.length === 0) {
      throw new Error("No readable text found. Scanned PDFs are not supported yet.");
    }

    await dbPool.query("UPDATE documents SET chunks_total = $2, chunks_done = 0 WHERE id = $1", [
      documentId,
      chunks.length,
    ]);

    const vectors = await embedDocumentChunks(
      chunks.map((chunk) => chunk.content),
      async (completed) => {
        await dbPool.query("UPDATE documents SET chunks_done = $2 WHERE id = $1", [
          documentId,
          completed,
        ]);
      },
    );

    const client = await dbPool.connect();
    try {
      await client.query("BEGIN");
      for (let index = 0; index < chunks.length; index++) {
        await client.query(
          `INSERT INTO document_chunks (document_id, user_id, chunk_index, page_number, content, embedding)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [documentId, userId, index, chunks[index].pageNumber, chunks[index].content, toVectorLiteral(vectors[index])],
        );
      }
      await client.query(
        "UPDATE documents SET status = 'ready', page_count = $2 WHERE id = $1",
        [documentId, pages.length],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    logger.error(
      { documentId, cause: error instanceof Error ? error.message : String(error) },
      "Failed to index document",
    );

    await dbPool.query("UPDATE documents SET status = 'failed', failure_reason = $2 WHERE id = $1", [
      documentId,
      toUserFacingFailure(error),
    ]);
  }
}

// Processing runs in this process, so a restart loses whatever was in flight
// and leaves the row stuck on 'processing'. On startup those documents are
// picked up again from the beginning, after discarding any chunks the
// interrupted run had already written.
export async function resumeInterruptedDocuments() {
  const interrupted = await dbPool.query<{ id: string; user_id: string; stored_file_path: string }>(
    "SELECT id, user_id, stored_file_path FROM documents WHERE status = 'processing'",
  );

  for (const document of interrupted.rows) {
    await dbPool.query("DELETE FROM document_chunks WHERE document_id = $1", [document.id]);
    await dbPool.query("UPDATE documents SET chunks_done = 0, chunks_total = NULL WHERE id = $1", [
      document.id,
    ]);
    logger.info({ documentId: document.id }, "Resuming interrupted document");
    void processDocument(document.id, document.user_id, document.stored_file_path);
  }

  return interrupted.rowCount ?? 0;
}

// The row is removed first; its chunks go with it through ON DELETE CASCADE.
// The stored file is deleted after, so nothing is left behind on disk.
export async function deleteDocument(userId: string, documentId: string) {
  const deleted = await dbPool.query<{ stored_file_path: string; file_name: string }>(
    "DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING stored_file_path, file_name",
    [documentId, userId],
  );

  if (deleted.rowCount === 0) return false;

  const { stored_file_path: storedFilePath, file_name: fileName } = deleted.rows[0];

  // Deleting the newest version of a file should leave the one before it in
  // use again, not leave the whole file unsearchable.
  await dbPool.query(
    `UPDATE documents SET is_current_version = true
     WHERE id = (
       SELECT id FROM documents
       WHERE user_id = $1 AND file_name = $2
       ORDER BY version DESC
       LIMIT 1
     )`,
    [userId, fileName],
  );

  await deleteExchangesCitingDocument(userId, documentId);
  await fs.rm(storedFilePath, { force: true });
  return true;
}
