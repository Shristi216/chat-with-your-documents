import { dbPool } from "../db/pool.js";
import { embedQuestion, toVectorLiteral } from "./embeddings.js";

export type RetrievedChunk = {
  chunkId: string;
  documentId: string;
  fileName: string;
  version: number;
  pageNumber: number;
  content: string;
  similarity: number;
};

const MAX_CHUNKS_RETRIEVED = 6;

// Cosine similarity runs from 0 to 1. Below this, matches are usually unrelated
// text that merely shares some vocabulary, so the question is treated as
// unanswerable rather than answered from weak evidence.
const MINIMUM_SIMILARITY = 0.45;

// Every filter that decides what a user is allowed to see lives in this one
// query, which is what the isolation tests exercise directly.
export async function searchChunksByVector(
  userId: string,
  questionVector: string,
  minimumSimilarity = MINIMUM_SIMILARITY,
): Promise<RetrievedChunk[]> {
  const result = await dbPool.query(
    `SELECT chunk.id,
            chunk.document_id,
            document.file_name,
            document.version,
            chunk.page_number,
            chunk.content,
            1 - (chunk.embedding <=> $2::vector) AS similarity
     FROM document_chunks chunk
     JOIN documents document ON document.id = chunk.document_id
     WHERE chunk.user_id = $1
       AND document.is_current_version = true
       AND document.status = 'ready'
     ORDER BY chunk.embedding <=> $2::vector
     LIMIT $3`,
    [userId, questionVector, MAX_CHUNKS_RETRIEVED],
  );

  return result.rows
    .map((row) => ({
      chunkId: row.id,
      documentId: row.document_id,
      fileName: row.file_name,
      version: row.version,
      pageNumber: row.page_number,
      content: row.content,
      similarity: Number(row.similarity),
    }))
    .filter((chunk) => chunk.similarity >= minimumSimilarity);
}

export async function findRelevantChunks(userId: string, question: string) {
  const questionVector = toVectorLiteral(await embedQuestion(question));
  return searchChunksByVector(userId, questionVector);
}
