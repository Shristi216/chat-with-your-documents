import { apiClient } from "./api-client";
import type { DocumentSummary } from "./api.types";

export async function fetchDocuments() {
  const body = await apiClient.get<{ documents: DocumentSummary[] }>("/documents");
  return body.documents;
}

export function uploadDocuments(files: File[]) {
  const formData = new FormData();
  for (const file of files) formData.append("files", file);

  return apiClient.postForm<{ documents: DocumentSummary[] }>("/documents", formData);
}

export function deleteDocument(documentId: string) {
  return apiClient.delete<void>(`/documents/${documentId}`);
}
