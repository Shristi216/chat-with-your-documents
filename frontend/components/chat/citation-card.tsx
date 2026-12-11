import type { Citation } from "@/lib/types";

export function CitationCard({ citation }: { citation: Citation }) {
  return (
    <li className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold text-slate-900">
        [{citation.sourceNumber}] {citation.fileName}
        <span className="ml-2 font-normal text-slate-500">page {citation.pageNumber}</span>
      </p>
      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
        {citation.excerpt}
      </p>
    </li>
  );
}
