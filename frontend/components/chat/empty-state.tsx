import Link from "next/link";
import type { DocumentSummary } from "@/lib/types";

const MAX_NAMES_SHOWN = 4;

export function ChatEmptyState({ documents }: { documents: DocumentSummary[] }) {
  const readyDocuments = documents.filter(
    (document) => document.status === "ready" && document.is_current_version,
  );

  const shownDocuments = readyDocuments.slice(0, MAX_NAMES_SHOWN);
  const hiddenCount = readyDocuments.length - shownDocuments.length;

  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <h2 className="text-lg font-semibold text-slate-900">Ask your documents</h2>

      {readyDocuments.length === 0 ? (
        <>
          <p className="mt-2 max-w-sm text-sm text-slate-600">
            You have nothing to search yet. Upload a document first, then ask away.
          </p>
          <Link
            href="/documents"
            className="mt-5 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Upload a document
          </Link>
        </>
      ) : (
        <>
          <p className="mt-2 max-w-md text-sm text-slate-600">
            Questions are answered only from your {readyDocuments.length} uploaded{" "}
            {readyDocuments.length === 1 ? "document" : "documents"}, and every answer shows the
            page it came from.
          </p>
          <ul className="mt-5 flex max-w-lg flex-wrap justify-center gap-2">
            {shownDocuments.map((document) => (
              <li
                key={document.id}
                className="max-w-56 truncate rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs text-slate-700"
                title={document.file_name}
              >
                {document.file_name}
              </li>
            ))}
            {hiddenCount > 0 && (
              <li className="rounded-full px-3.5 py-1.5 text-xs text-slate-500">
                and {hiddenCount} more
              </li>
            )}
          </ul>
        </>
      )}
    </div>
  );
}
