export type DocumentSummary = {
  id: string;
  file_name: string;
  byte_size: string;
  page_count: number | null;
  chunks_total: number | null;
  chunks_done: number;
  version: number;
  is_current_version: boolean;
  status: string;
  failure_reason: string | null;
  created_at: string;
};

export type Citation = {
  sourceNumber: number;
  documentId: string;
  fileName: string;
  pageNumber: number;
  excerpt: string;
  context?: string;
};

export type Answer = {
  answer: string;
  citations: Citation[];
};

export type StoredExchange = {
  id: string;
  question: string;
  answer: string;
  citations: Citation[];
  created_at: string;
};

export type AuthResult = {
  user: { id: string; email: string };
};
