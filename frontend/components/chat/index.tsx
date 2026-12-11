"use client";

import { useEffect, useRef, useState } from "react";
import ChatEmptyState from "./empty-state";
import ExchangeView, { type Exchange } from "./exchange";
import QuestionBubble from "./message-bubble";
import QuestionForm from "./question-form";
import ScopeBar from "./scope-bar";
import ThinkingIndicator from "./thinking-indicator";
import { findSearchableDocuments } from "./helper";
import Nav from "@/components/common/nav";
import ErrorMessage from "@/common-util/components/error-message";
import { useRequireAuth } from "@/common-util/hooks/use-session";
import { askQuestion, clearChatHistory, fetchChatHistory } from "@/services/chat.api";
import { fetchDocuments } from "@/services/documents.api";
import type { DocumentSummary } from "@/services/api.types";

export default function ChatView() {
  const isSignedIn = useRequireAuth();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const scrollAnchorRef = useRef<HTMLDivElement>(null);

  // Past answers come back from the server, so a refresh or a different device
  // shows the same conversation rather than an empty page.
  useEffect(() => {
    if (!isSignedIn) return;

    fetchChatHistory()
      .then(setExchanges)
      .catch(() => setExchanges([]))
      .finally(() => setIsLoadingHistory(false));

    fetchDocuments()
      .then(setDocuments)
      .catch(() => setDocuments([]));
  }, [isSignedIn]);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [exchanges, pendingQuestion]);

  // The question is shown straight away and the answer fills in underneath, so
  // the user can see what was asked while the search runs.
  async function handleAsk(question: string) {
    setErrorMessage("");
    setPendingQuestion(question);

    try {
      const result = await askQuestion(question, selectedDocumentId);
      setExchanges((previous) => [
        ...previous,
        { question, answer: result.answer, citations: result.citations },
      ]);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not get an answer");
    } finally {
      setPendingQuestion(null);
    }
  }

  async function handleClear() {
    if (!confirm("Delete this conversation?")) return;
    await clearChatHistory();
    setExchanges([]);
  }

  if (!isSignedIn) return null;

  const searchableDocuments = findSearchableDocuments(documents);
  const hasConversation = exchanges.length > 0 || pendingQuestion !== null;

  return (
    <div className="flex h-screen flex-col">
      <Nav />

      {searchableDocuments.length > 1 && (
        <ScopeBar
          documents={searchableDocuments}
          selectedDocumentId={selectedDocumentId}
          onSelect={setSelectedDocumentId}
        />
      )}

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto h-full max-w-3xl px-4 pt-6 pb-10 sm:px-6 sm:pt-8">
          {isLoadingHistory ? null : hasConversation ? (
            <div className="space-y-8">
              <div className="flex justify-end">
                <button
                  onClick={handleClear}
                  className="text-xs text-slate-500 underline underline-offset-4 transition hover:text-slate-900"
                >
                  Clear conversation
                </button>
              </div>

              {exchanges.map((exchange, index) => (
                <ExchangeView key={index} exchange={exchange} />
              ))}

              {pendingQuestion && (
                <div className="space-y-4">
                  <QuestionBubble question={pendingQuestion} />
                  <ThinkingIndicator />
                </div>
              )}
            </div>
          ) : (
            <ChatEmptyState documents={searchableDocuments} />
          )}
          <div ref={scrollAnchorRef} />
        </div>
      </div>

      <div className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-3 sm:px-6 sm:py-4">
          <div className="mb-2">
            <ErrorMessage message={errorMessage} />
          </div>
          <QuestionForm isAsking={pendingQuestion !== null} onAsk={handleAsk} />
          <p className="mt-2 text-center text-xs text-slate-400">
            Answers are drawn only from your uploaded documents.
          </p>
        </div>
      </div>
    </div>
  );
}
