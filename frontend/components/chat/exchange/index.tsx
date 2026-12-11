import AnswerBlock from "../answer-block";
import QuestionBubble from "../message-bubble";
import type { Citation } from "@/services/api.types";

export type Exchange = {
  question: string;
  answer: string;
  citations: Citation[];
};

export default function ExchangeView({ exchange }: { exchange: Exchange }) {
  return (
    <div className="space-y-4">
      <QuestionBubble question={exchange.question} />
      <AnswerBlock answer={exchange.answer} citations={exchange.citations} />
    </div>
  );
}
