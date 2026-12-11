import type { DocumentSummary } from "@/lib/types";

type ScopeBarProps = {
  documents: DocumentSummary[];
  selectedDocumentId: string | null;
  onSelect: (documentId: string | null) => void;
};

// The scope applies to the whole conversation, not to one message, so it sits
// with the conversation rather than inside the box you type in.
export function ScopeBar({ documents, selectedDocumentId, onSelect }: ScopeBarProps) {
  const selectedDocument = documents.find((document) => document.id === selectedDocumentId);

  return (
    <div className="shrink-0 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2.5 text-xs sm:px-6">
        <span className="text-slate-500">Searching</span>

        <div className="relative">
          <select
            value={selectedDocumentId ?? ""}
            onChange={(event) => onSelect(event.target.value || null)}
            className="max-w-44 cursor-pointer sm:max-w-72 appearance-none truncate rounded-full border border-slate-300 bg-white py-1 pl-3 pr-7 font-medium text-slate-900 transition hover:border-slate-400 focus:border-slate-900 focus:outline-none"
          >
            <option value="">
              all {documents.length} documents
            </option>
            {documents.map((document) => (
              <option key={document.id} value={document.id}>
                {document.file_name}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
            ▾
          </span>
        </div>

        {selectedDocument && (
          <button
            onClick={() => onSelect(null)}
            className="text-slate-500 underline underline-offset-2 transition hover:text-slate-900"
          >
            clear
          </button>
        )}
      </div>
    </div>
  );
}
