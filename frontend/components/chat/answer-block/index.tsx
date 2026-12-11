import Markdown from "react-markdown";
import SourceList from "../source-list";
import type { Citation } from "@/services/api.types";

type AnswerBlockProps = {
  answer: string;
  citations: Citation[];
};

export default function AnswerBlock({ answer, citations }: AnswerBlockProps) {
  return (
    <div className="flex justify-start">
      <div className="max-w-full sm:max-w-[85%]">
        <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3">
          <div className="prose-answer text-sm text-slate-800">
            <Markdown>{answer}</Markdown>
          </div>
        </div>

        {citations.length > 0 && <SourceList citations={citations} />}
      </div>
    </div>
  );
}
