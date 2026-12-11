import DocumentRow from "../document-row";
import { findQueuedDocumentIds } from "../helper";
import type { DocumentSummary } from "@/services/api.types";

type DocumentListProps = {
  documents: DocumentSummary[];
  onDelete: (document: DocumentSummary) => void;
};

export default function DocumentList({ documents, onDelete }: DocumentListProps) {
  const queuedDocumentIds = findQueuedDocumentIds(documents);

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
            isWaitingInQueue={queuedDocumentIds.has(document.id)}
            onDelete={onDelete}
          />
        ))
      )}
    </ul>
  );
}
