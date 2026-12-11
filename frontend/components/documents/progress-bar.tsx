import type { DocumentSummary } from "@/lib/types";

export function ProgressBar({ document }: { document: DocumentSummary }) {
  if (document.status !== "processing") return null;
  if (document.chunks_total === null) return null;

  const percentage =
    document.chunks_total === null
      ? 0
      : Math.round((document.chunks_done / document.chunks_total) * 100);

  return (
    <div className="mt-2 h-1 w-48 overflow-hidden rounded-full bg-slate-200">
      <div
        className="h-full rounded-full bg-amber-500 transition-all duration-500"
        style={{ width: `${Math.max(percentage, 2)}%` }}
      />
    </div>
  );
}
