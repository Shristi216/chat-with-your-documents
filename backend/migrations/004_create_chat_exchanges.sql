-- One row per question and its answer. Keeping the pair together means that
-- removing an answer never leaves an orphan question behind.
CREATE TABLE chat_exchanges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  citations JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX chat_exchanges_user_idx ON chat_exchanges (user_id, created_at);
