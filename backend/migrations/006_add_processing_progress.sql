-- Embedding a long document takes minutes, so the row carries how far it has
-- got. Without this a user cannot tell a slow upload from a stuck one.
ALTER TABLE documents
  ADD COLUMN chunks_total INTEGER,
  ADD COLUMN chunks_done INTEGER NOT NULL DEFAULT 0;
