import type { DocumentSummary } from "@/services/api.types";

// Only documents that are fully indexed and not replaced can answer a question,
// so those are the ones offered as a scope and named in the empty state.
export function findSearchableDocuments(documents: DocumentSummary[]) {
  return documents.filter(
    (document) => document.status === "ready" && document.is_current_version,
  );
}
