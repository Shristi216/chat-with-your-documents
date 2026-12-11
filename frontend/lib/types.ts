export type DocumentSummary = {
  id: string;
  file_name: string;
  byte_size: string;
  page_count: number | null;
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
  token: string;
  user: { id: string; email: string };
};
