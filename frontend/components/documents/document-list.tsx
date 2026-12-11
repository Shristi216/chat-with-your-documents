import { DocumentRow } from "./document-row";
import type { DocumentSummary } from "@/lib/types";

type DocumentListProps = {
  documents: DocumentSummary[];
  onDelete: (documentId: string) => void;
};

export function DocumentList({ documents, onDelete }: DocumentListProps) {
  return (
    <ul className="mt-8 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      {documents.length === 0 ? (
        <li className="px-5 py-8 text-center text-sm text-slate-500">
          No documents yet. Upload one to start asking questions.
        </li>
      ) : (
        documents.map((document) => (
          <DocumentRow key={document.id} document={document} onDelete={onDelete} />
        ))
      )}
    </ul>
  );
}
