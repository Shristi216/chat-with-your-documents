import ProgressBar from "../progress-bar";
import StatusBadge from "../status-badge";
import { formatSize } from "../helper";
import Button from "@/common-util/components/button";
import type { DocumentSummary } from "@/services/api.types";

type DocumentRowProps = {
  document: DocumentSummary;
  isWaitingInQueue: boolean;
  onDelete: (document: DocumentSummary) => void;
};

export default function DocumentRow({ document, isWaitingInQueue, onDelete }: DocumentRowProps) {
  return (
    <li className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{document.file_name}</p>
        <p className="mt-1 text-xs text-slate-500">
          v{document.version}
          {!document.is_current_version && " (replaced)"} · {formatSize(document.byte_size)}
          {document.page_count !== null && ` · ${document.page_count} pages`}
        </p>
        {document.failure_reason && (
          <p className="mt-1 text-xs text-red-600">{document.failure_reason}</p>
        )}
        <ProgressBar document={document} />
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <StatusBadge document={document} isWaitingInQueue={isWaitingInQueue} />
        <Button variant="quiet" onClick={() => onDelete(document)} className="hover:text-red-600">
          Delete
        </Button>
      </div>
    </li>
  );
}
