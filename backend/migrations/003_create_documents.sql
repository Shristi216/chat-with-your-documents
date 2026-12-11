CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  stored_file_path TEXT NOT NULL,
  byte_size BIGINT NOT NULL,
  page_count INTEGER,
  version INTEGER NOT NULL DEFAULT 1,
  is_current_version BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'processing',
  failure_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  page_number INTEGER NOT NULL,
  content TEXT NOT NULL,
  embedding vector(768) NOT NULL
);

CREATE INDEX documents_user_idx ON documents (user_id, created_at DESC);

-- Searches always filter by user first, so the user column leads the index.
CREATE INDEX chunks_user_idx ON document_chunks (user_id);

-- IVFFlat keeps vector search fast as the table grows. It needs rows to train
-- on, so it is only useful once documents have been uploaded.
CREATE INDEX chunks_embedding_idx ON document_chunks
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
