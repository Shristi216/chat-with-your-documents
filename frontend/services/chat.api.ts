import { apiClient } from "./api-client";
import type { Answer, StoredExchange } from "./api.types";

export function askQuestion(question: string, documentId: string | null) {
  return apiClient.post<Answer>("/chat", { question, documentId });
}

export async function fetchChatHistory() {
  const body = await apiClient.get<{ exchanges: StoredExchange[] }>("/chat");
  return body.exchanges;
}

export function clearChatHistory() {
  return apiClient.delete<void>("/chat");
}
