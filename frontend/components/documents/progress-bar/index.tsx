import { progressPercentage } from "../helper";
import type { DocumentSummary } from "@/services/api.types";

export default function ProgressBar({ document }: { document: DocumentSummary }) {
  if (document.status !== "processing" || document.chunks_total === null) return null;

  return (
    <div className="mt-2 h-1 w-48 overflow-hidden rounded-full bg-slate-200">
      {/* A sliver of colour at zero shows the bar is a track, not a blank line. */}
      <div
        className="h-full rounded-full bg-amber-500 transition-all duration-500"
        style={{ width: `${Math.max(progressPercentage(document), 2)}%` }}
      />
    </div>
  );
}
