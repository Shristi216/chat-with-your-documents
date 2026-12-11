-- Vector search matches meaning but is weak on exact strings: an agreement
-- number or a clause reference is a token, not a concept. A keyword index over
-- the same chunks covers that case, and the two are combined at query time.
ALTER TABLE document_chunks
  ADD COLUMN content_search tsvector
  GENERATED ALWAYS AS (to_tsvector('english', content)) STORED;

CREATE INDEX chunks_content_search_idx ON document_chunks USING gin (content_search);
