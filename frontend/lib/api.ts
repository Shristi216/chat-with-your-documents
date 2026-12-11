import { readToken } from "./token";
import type { Answer, AuthResult, DocumentSummary, StoredExchange } from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function request(path: string, options: RequestInit = {}) {
  const token = readToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (response.status === 204) return null;

  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? "Request failed");
  return body;
}

export function signUp(email: string, password: string): Promise<AuthResult> {
  return request("/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

export function logIn(email: string, password: string): Promise<AuthResult> {
  return request("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

export async function fetchDocuments(): Promise<DocumentSummary[]> {
  const body = await request("/documents");
  return body.documents;
}

export function uploadDocuments(files: File[]) {
  const formData = new FormData();
  for (const file of files) formData.append("files", file);
  return request("/documents", { method: "POST", body: formData });
}

export function deleteDocument(documentId: string) {
  return request(`/documents/${documentId}`, { method: "DELETE" });
}

export async function fetchChatHistory(): Promise<StoredExchange[]> {
  const body = await request("/chat");
  return body.exchanges;
}

export function clearChatHistory() {
  return request("/chat", { method: "DELETE" });
}

export function askQuestion(question: string): Promise<Answer> {
  return request("/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
}
