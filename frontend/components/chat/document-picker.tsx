import type { DocumentSummary } from "@/lib/types";

type DocumentPickerProps = {
  documents: DocumentSummary[];
  selectedDocumentId: string | null;
  onSelect: (documentId: string | null) => void;
};

export function DocumentPicker({
  documents,
  selectedDocumentId,
  onSelect,
}: DocumentPickerProps) {
  if (documents.length < 2) return null;

  return (
    <label className="flex items-center gap-2 text-xs text-slate-500">
      Search
      <select
        value={selectedDocumentId ?? ""}
        onChange={(event) => onSelect(event.target.value || null)}
        className="max-w-64 truncate rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:border-slate-900"
      >
        <option value="">all documents</option>
        {documents.map((document) => (
          <option key={document.id} value={document.id}>
            {document.file_name}
          </option>
        ))}
      </select>
    </label>
  );
}
