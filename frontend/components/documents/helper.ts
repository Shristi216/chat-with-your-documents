import type { DocumentSummary } from "@/services/api.types";

export function formatSize(bytes: string) {
  return `${(Number(bytes) / 1024 / 1024).toFixed(1)} MB`;
}

export function progressPercentage(document: DocumentSummary) {
  if (document.chunks_total === null || document.chunks_total === 0) return 0;
  return Math.round((document.chunks_done / document.chunks_total) * 100);
}

// Chunk counts are an internal detail. The words say what is happening and the
// percentage says how far along it is.
export function documentStage(document: DocumentSummary, isWaitingInQueue: boolean) {
  if (document.status === "ready") return "ready";
  if (document.status === "failed") return "failed";
  if (document.chunks_total === null) return "reading the file";

  const percentage = progressPercentage(document);

  if (isWaitingInQueue) return `waiting its turn · ${percentage}%`;
  if (percentage === 0) return `starting · ${percentage}%`;
  if (percentage >= 99) return `almost there · ${percentage}%`;

  return `preparing · ${percentage}%`;
}

// Only one document is indexed at a time, so any other that has not started yet
// is queued behind the one that has.
export function findQueuedDocumentIds(documents: DocumentSummary[]) {
  const activeDocument = documents.find(
    (document) => document.status === "processing" && document.chunks_done > 0,
  );

  if (!activeDocument) return new Set<string>();

  return new Set(
    documents
      .filter(
        (document) =>
          document.id !== activeDocument.id &&
          document.status === "processing" &&
          document.chunks_total !== null &&
          document.chunks_done === 0,
      )
      .map((document) => document.id),
  );
}

export function isStillProcessing(documents: DocumentSummary[]) {
  return documents.some((document) => document.status === "processing");
}
