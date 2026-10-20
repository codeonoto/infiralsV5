CREATE TABLE IF NOT EXISTS subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','unsubscribed')),
  consent_at INTEGER NOT NULL,
  consent_version TEXT NOT NULL,
  confirm_hash TEXT,
  confirm_expires INTEGER,
  unsubscribe_hash TEXT,
  last_send INTEGER NOT NULL DEFAULT 0,
  attempt_window INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS subscribers_confirmation ON subscribers(confirm_hash);
CREATE UNIQUE INDEX IF NOT EXISTS subscribers_unsubscribe ON subscribers(unsubscribe_hash);
CREATE TABLE IF NOT EXISTS browser_sessions (
  hash TEXT PRIMARY KEY,
  subscriber_id TEXT NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
  verified INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS browser_sessions_expiry ON browser_sessions(expires);
CREATE TABLE IF NOT EXISTS send_budget (day TEXT PRIMARY KEY, count INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS unsubscribe_tokens (
  hash TEXT PRIMARY KEY,
  subscriber_id TEXT NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE
);
