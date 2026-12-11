import { documentStage } from "../helper";
import type { DocumentSummary } from "@/services/api.types";

const statusStyles: Record<string, string> = {
  ready: "bg-green-100 text-green-800",
  processing: "bg-amber-100 text-amber-800",
  failed: "bg-red-100 text-red-800",
};

type StatusBadgeProps = {
  document: DocumentSummary;
  isWaitingInQueue: boolean;
};

export default function StatusBadge({ document, isWaitingInQueue }: StatusBadgeProps) {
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
