import { StatusBadge } from "./status-badge";
import { Button } from "@/components/ui/button";
import type { DocumentSummary } from "@/lib/types";

function formatSize(bytes: string) {
  return `${(Number(bytes) / 1024 / 1024).toFixed(1)} MB`;
}

type DocumentRowProps = {
  document: DocumentSummary;
  onDelete: (documentId: string) => void;
};

export function DocumentRow({ document, onDelete }: DocumentRowProps) {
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
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <StatusBadge status={document.status} />
        <Button variant="quiet" onClick={() => onDelete(document.id)} className="hover:text-red-600">
          Delete
        </Button>
      </div>
    </li>
  );
}
