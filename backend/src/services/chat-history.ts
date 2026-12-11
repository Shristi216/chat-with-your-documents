import { dbPool } from "../db/pool.js";
import type { Citation } from "./answers.js";

export type StoredExchange = {
  id: string;
  question: string;
  answer: string;
  citations: Citation[];
  created_at: string;
};

const MAX_EXCHANGES_RETURNED = 100;

export async function listExchanges(userId: string): Promise<StoredExchange[]> {
  const result = await dbPool.query<StoredExchange>(
    `SELECT id, question, answer, citations, created_at
     FROM chat_exchanges
     WHERE user_id = $1
     ORDER BY created_at
     LIMIT $2`,
    [userId, MAX_EXCHANGES_RETURNED],
  );
  return result.rows;
}

export async function saveExchange(
  userId: string,
  question: string,
  answer: string,
  citations: Citation[],
) {
  await dbPool.query(
    "INSERT INTO chat_exchanges (user_id, question, answer, citations) VALUES ($1, $2, $3, $4)",
    [userId, question, answer, JSON.stringify(citations)],
  );
}

export async function clearExchanges(userId: string) {
  await dbPool.query("DELETE FROM chat_exchanges WHERE user_id = $1", [userId]);
}

// An answer repeats text taken from the document it cites, so deleting the
// document has to take those answers with it. Otherwise "delete" would leave
// readable pieces of the file behind in the chat.
export async function deleteExchangesCitingDocument(userId: string, documentId: string) {
  await dbPool.query(
    `DELETE FROM chat_exchanges
     WHERE user_id = $1
       AND EXISTS (
         SELECT 1 FROM jsonb_array_elements(citations) AS citation
         WHERE citation->>'documentId' = $2
       )`,
    [userId, documentId],
  );
}
