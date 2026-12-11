import { GoogleGenAI } from "@google/genai";
import { config } from "../config.js";
import { withRetry } from "./retry.js";
import { enqueueEmbedding } from "./embedding-queue.js";

export const EMBEDDING_DIMENSIONS = 768;

const EMBEDDING_MODEL = "gemini-embedding-001";

const gemini = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });

// Gemini embeds documents and questions differently: a stored passage and the
// question asked about it are not the same kind of text, and telling the model
// which one it is given measurably improves retrieval.
async function embedOne(text: string, taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY") {
  const priority = taskType === "RETRIEVAL_QUERY" ? "question" : "document";

  const response = await withRetry(() =>
    enqueueEmbedding(priority, () =>
      gemini.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: text,
        config: { taskType, outputDimensionality: EMBEDDING_DIMENSIONS },
      }),
    ),
  );

  const values = response.embeddings?.[0]?.values;
  if (!values) throw new Error("Embedding response contained no vector");
  return values;
}

export async function embedDocumentChunks(
  texts: string[],
  onProgress?: (completed: number) => Promise<void>,
): Promise<number[][]> {
  const vectors: number[][] = [];

  for (let index = 0; index < texts.length; index++) {
    vectors.push(await embedOne(texts[index], "RETRIEVAL_DOCUMENT"));
    await onProgress?.(index + 1);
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
