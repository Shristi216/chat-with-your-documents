CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Emails are compared lowercased so the same address cannot register twice.
CREATE UNIQUE INDEX users_email_unique ON users (lower(email));
