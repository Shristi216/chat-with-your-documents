import { QuestionBubble } from "./message-bubble";
import { AnswerBlock } from "./answer-block";
import type { Citation } from "@/lib/types";

export type Exchange = {
  question: string;
  answer: string;
  citations: Citation[];
};

export function ExchangeView({ exchange }: { exchange: Exchange }) {
  return (
    <div className="space-y-4">
      <QuestionBubble question={exchange.question} />
      <AnswerBlock answer={exchange.answer} citations={exchange.citations} />
    </div>
  );
}
