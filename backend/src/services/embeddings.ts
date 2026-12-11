import { GoogleGenAI } from "@google/genai";
import { config } from "../config.js";
import { withRetry } from "./retry.js";

export const EMBEDDING_DIMENSIONS = 768;

const EMBEDDING_MODEL = "gemini-embedding-001";

// The free tier allows 100 embedding requests per minute and rejects the batch
// endpoint, so chunks are embedded one at a time with a gap between requests.
const MINIMUM_GAP_BETWEEN_REQUESTS_MS = 700;

const gemini = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// Gemini embeds documents and questions differently: a stored passage and the
// question asked about it are not the same kind of text, and telling the model
// which one it is given measurably improves retrieval.
async function embedOne(text: string, taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY") {
  const response = await withRetry(() =>
    gemini.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: text,
      config: { taskType, outputDimensionality: EMBEDDING_DIMENSIONS },
    }),
  );

  const values = response.embeddings?.[0]?.values;
  if (!values) throw new Error("Embedding response contained no vector");
  return values;
}

export async function embedDocumentChunks(texts: string[]): Promise<number[][]> {
  const vectors: number[][] = [];

  for (let index = 0; index < texts.length; index++) {
    if (index > 0) await wait(MINIMUM_GAP_BETWEEN_REQUESTS_MS);
    vectors.push(await embedOne(texts[index], "RETRIEVAL_DOCUMENT"));
  }

  return vectors;
}

export function embedQuestion(question: string) {
  return embedOne(question, "RETRIEVAL_QUERY");
}

// pgvector accepts a vector as the string form "[1,2,3]".
export function toVectorLiteral(vector: number[]) {
  return `[${vector.join(",")}]`;
}
