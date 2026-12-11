"use client";

import { useEffect, useRef, useState } from "react";

type QuestionFormProps = {
  isAsking: boolean;
  onAsk: (question: string) => void;
};

export function QuestionForm({ isAsking, onAsk }: QuestionFormProps) {
  const [question, setQuestion] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // The cursor returns to the box once an answer arrives, so a follow-up
  // question can be typed without reaching for the mouse.
  useEffect(() => {
    if (!isAsking) inputRef.current?.focus();
  }, [isAsking]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isAsking) return;

    setQuestion("");
    onAsk(trimmed);
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <input
        ref={inputRef}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        placeholder="Ask a question about your documents"
        className="flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-slate-900"
      />
      <button
        type="submit"
        disabled={isAsking || question.trim().length === 0}
        className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40"
      >
        Ask
      </button>
    </form>
  );
}
