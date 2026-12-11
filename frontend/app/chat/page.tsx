"use client";

import { useEffect, useRef, useState } from "react";
import { Nav } from "@/components/nav";
import { ExchangeView, type Exchange } from "@/components/chat/exchange";
import { QuestionBubble } from "@/components/chat/message-bubble";
import { QuestionForm } from "@/components/chat/question-form";
import { ChatEmptyState } from "@/components/chat/empty-state";
import { ScopeBar } from "@/components/chat/scope-bar";
import { ThinkingIndicator } from "@/components/chat/thinking-indicator";
import { ErrorMessage } from "@/components/ui/error-message";
import { askQuestion, clearChatHistory, fetchChatHistory, fetchDocuments } from "@/lib/api";
import { useRequireAuth } from "@/lib/session";
import type { DocumentSummary } from "@/lib/types";

export default function ChatPage() {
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

  const hasConversation = exchanges.length > 0 || pendingQuestion !== null;
  const searchableDocuments = documents.filter(
    (document) => document.status === "ready" && document.is_current_version,
  );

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
                  className="text-xs text-slate-500 underline underline-offset-4 hover:text-slate-900"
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
            <ChatEmptyState documents={documents} />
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
