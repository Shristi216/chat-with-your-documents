import type { DocumentSummary } from "@/lib/types";

const statusStyles: Record<string, string> = {
  ready: "bg-green-100 text-green-800",
  processing: "bg-amber-100 text-amber-800",
  failed: "bg-red-100 text-red-800",
};

// Indexing runs through one queue, so a second upload really is waiting rather
// than stalled. Saying so is the difference between patience and a refresh.
export function documentStage(document: DocumentSummary, isWaitingInQueue: boolean) {
  if (document.status === "ready") return "ready";
  if (document.status === "failed") return "failed";
  if (document.chunks_total === null) return "reading the file";

  const percentage = Math.round((document.chunks_done / document.chunks_total) * 100);

  // The words say what is happening, the number says how far along it is.
  if (isWaitingInQueue) return `waiting its turn · ${percentage}%`;
  if (percentage === 0) return `starting · ${percentage}%`;
  if (percentage >= 99) return `almost there · ${percentage}%`;

  return `preparing · ${percentage}%`;
}

type StatusBadgeProps = {
  document: DocumentSummary;
  isWaitingInQueue: boolean;
};

export function StatusBadge({ document, isWaitingInQueue }: StatusBadgeProps) {
  return (
    <span
      className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
        statusStyles[document.status] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {documentStage(document, isWaitingInQueue)}
    </span>
  );
}
