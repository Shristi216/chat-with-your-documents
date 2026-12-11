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
  hasKeywordMatch: boolean;
};

const CANDIDATES_PER_SEARCH = 20;
const MAX_CHUNKS_RETURNED = 6;

// Cosine similarity runs from 0 to 1. Below this, a vector match is usually
// unrelated text that happens to share some vocabulary.
const MINIMUM_SIMILARITY = 0.45;

// Reciprocal rank fusion: each list contributes 1/(RANK_CONSTANT + rank), so a
// chunk ranked highly by either search scores well and one ranked highly by
// both wins. The constant keeps the top result from dominating everything else.
const RANK_CONSTANT = 60;

type SearchRow = {
  id: string;
  document_id: string;
  file_name: string;
  version: number;
  page_number: number;
  content: string;
  similarity: string | null;
  has_keyword_match: boolean;
};

// Both searches read the same filtered set of chunks: this user, current
// versions only, fully processed documents only.
const HYBRID_SEARCH_SQL = `
WITH allowed_chunks AS (
  SELECT chunk.id, chunk.document_id, chunk.page_number, chunk.content,
         chunk.embedding, chunk.content_search,
         document.file_name, document.version
  FROM document_chunks chunk
  JOIN documents document ON document.id = chunk.document_id
  WHERE chunk.user_id = $1
    AND document.is_current_version = true
    AND document.status = 'ready'
    AND ($7::uuid IS NULL OR document.id = $7)
),
vector_matches AS (
  SELECT id,
         row_number() OVER (ORDER BY embedding <=> $2::vector) AS rank,
         1 - (embedding <=> $2::vector) AS similarity
  FROM allowed_chunks
  ORDER BY embedding <=> $2::vector
  LIMIT $4
),
keyword_matches AS (
  SELECT id,
         row_number() OVER (ORDER BY ts_rank(content_search, websearch_to_tsquery('english', $3)) DESC) AS rank
  FROM allowed_chunks
  WHERE content_search @@ websearch_to_tsquery('english', $3)
  ORDER BY ts_rank(content_search, websearch_to_tsquery('english', $3)) DESC
  LIMIT $4
)
SELECT allowed_chunks.id,
       allowed_chunks.document_id,
       allowed_chunks.file_name,
       allowed_chunks.version,
       allowed_chunks.page_number,
       allowed_chunks.content,
       vector_matches.similarity,
       keyword_matches.id IS NOT NULL AS has_keyword_match
FROM allowed_chunks
LEFT JOIN vector_matches ON vector_matches.id = allowed_chunks.id
LEFT JOIN keyword_matches ON keyword_matches.id = allowed_chunks.id
WHERE vector_matches.id IS NOT NULL OR keyword_matches.id IS NOT NULL
ORDER BY
  COALESCE(1.0 / ($5 + vector_matches.rank), 0) +
  COALESCE(1.0 / ($5 + keyword_matches.rank), 0) DESC
LIMIT $6
`;

// A chunk is evidence if the question means the same thing (a strong vector
// match) or if it literally contains the words asked about (a keyword match).
// Requiring both would lose exact lookups; requiring neither would answer
// everything from whatever came back.
function isUsableEvidence(chunk: RetrievedChunk, minimumSimilarity: number) {
  return chunk.similarity >= minimumSimilarity || chunk.hasKeywordMatch;
}

export async function searchChunks(
  userId: string,
  questionVector: string,
  question: string,
  documentId: string | null = null,
  minimumSimilarity = MINIMUM_SIMILARITY,
): Promise<RetrievedChunk[]> {
  const result = await dbPool.query<SearchRow>(HYBRID_SEARCH_SQL, [
    userId,
    questionVector,
    question,
    CANDIDATES_PER_SEARCH,
    RANK_CONSTANT,
    MAX_CHUNKS_RETURNED,
    documentId,
  ]);

  return result.rows
    .map((row) => ({
      chunkId: row.id,
      documentId: row.document_id,
      fileName: row.file_name,
      version: row.version,
      pageNumber: row.page_number,
      content: row.content,
      similarity: row.similarity === null ? 0 : Number(row.similarity),
      hasKeywordMatch: row.has_keyword_match,
    }))
    .filter((chunk) => isUsableEvidence(chunk, minimumSimilarity));
}

export async function findRelevantChunks(
  userId: string,
  question: string,
  documentId: string | null = null,
) {
  const questionVector = toVectorLiteral(await embedQuestion(question));
  return searchChunks(userId, questionVector, question, documentId);
}
