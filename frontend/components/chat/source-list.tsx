"use client";

import { useState } from "react";
import type { Citation } from "@/lib/types";

export function SourceList({ citations }: { citations: Citation[] }) {
  const [openSourceNumber, setOpenSourceNumber] = useState<number | null>(null);
  const openCitation = citations.find((citation) => citation.sourceNumber === openSourceNumber);

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-slate-500">Sources</span>

        {citations.map((citation) => {
          const isOpen = citation.sourceNumber === openSourceNumber;
          return (
            <button
              key={citation.sourceNumber}
              onClick={() => setOpenSourceNumber(isOpen ? null : citation.sourceNumber)}
              title={`${citation.fileName}, page ${citation.pageNumber}`}
              className={`flex max-w-52 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                isOpen
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
              }`}
            >
              <span className="font-semibold">{citation.sourceNumber}</span>
              <span className="truncate">{citation.fileName}</span>
              <span className={isOpen ? "text-slate-300" : "text-slate-400"}>
                p{citation.pageNumber}
              </span>
            </button>
          );
        })}
      </div>

      {openCitation && (
        <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-medium text-slate-500">
            {openCitation.fileName} · page {openCitation.pageNumber}
          </p>
          {/* The whole passage the answer drew on, kept as it sits in the
              document so columns in a table still line up. */}
          <pre className="mt-1.5 max-h-72 overflow-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
            {/* Answers stored before citations carried the full passage only
                have the preview, so fall back to it. */}
            {openCitation.context ?? openCitation.excerpt}
          </pre>
        </div>
      )}
    </div>
  );
}
