import { DocumentRow } from "./document-row";
import type { DocumentSummary } from "@/lib/types";

type DocumentListProps = {
  documents: DocumentSummary[];
  onDelete: (document: DocumentSummary) => void;
};

export function DocumentList({ documents, onDelete }: DocumentListProps) {
  // Only one document is embedded at a time, so any other that has not started
  // yet is queued behind the one that has.
  const activeDocumentId = documents.find(
    (document) => document.status === "processing" && document.chunks_done > 0,
  )?.id;

  return (
    <ul className="mt-8 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      {documents.length === 0 ? (
        <li className="px-5 py-8 text-center text-sm text-slate-500">
          No documents yet. Upload one to start asking questions.
        </li>
      ) : (
        documents.map((document) => (
          <DocumentRow
            key={document.id}
            document={document}
            isWaitingInQueue={
              document.status === "processing" &&
              document.chunks_total !== null &&
              document.chunks_done === 0 &&
              activeDocumentId !== undefined &&
              activeDocumentId !== document.id
            }
            onDelete={onDelete}
          />
        ))
      )}
    </ul>
  );
}
