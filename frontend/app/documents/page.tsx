"use client";

import { useCallback, useEffect, useState } from "react";
import { Nav } from "@/components/nav";
import { DocumentList } from "@/components/documents/document-list";
import { UploadButton } from "@/components/documents/upload-button";
import { ErrorMessage } from "@/components/ui/error-message";
import { PageHeading } from "@/components/ui/page-heading";
import { deleteDocument, fetchDocuments, uploadDocuments } from "@/lib/api";
import { useRequireAuth } from "@/lib/session";
import type { DocumentSummary } from "@/lib/types";

const POLL_INTERVAL_MS = 2000;

export default function DocumentsPage() {
  const isSignedIn = useRequireAuth();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const loadDocuments = useCallback(async () => {
    try {
      setDocuments(await fetchDocuments());
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not load documents");
    }
  }, []);

  useEffect(() => {
    if (isSignedIn) loadDocuments();
  }, [isSignedIn, loadDocuments]);

  // Parsing and embedding finish after the upload responds, so the list keeps
  // refreshing while any document is still being processed.
  useEffect(() => {
    if (!documents.some((document) => document.status === "processing")) return;

    const timer = setInterval(loadDocuments, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [documents, loadDocuments]);

  async function handleUpload(files: File[]) {
    setErrorMessage("");
    setIsUploading(true);
    try {
      await uploadDocuments(files);
      await loadDocuments();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete(document: DocumentSummary) {
    const confirmed = confirm(
      `Delete "${document.file_name}"?\n\nIts text, its search index and any past answers that quoted it are removed too.`,
    );
    if (!confirmed) return;

    await deleteDocument(document.id);
    await loadDocuments();
  }

  if (!isSignedIn) return null;

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <PageHeading
            title="Your documents"
            description="PDFs only, up to 25 MB each. Uploading the same file name again creates a new version."
          />
          <UploadButton isUploading={isUploading} onFilesChosen={handleUpload} />
        </div>

        <div className="mt-4">
          <ErrorMessage message={errorMessage} />
        </div>

        <DocumentList documents={documents} onDelete={handleDelete} />
      </main>
    </>
  );
}
