CREATE TABLE content (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL,
  data TEXT NOT NULL
);

CREATE TABLE editor_session (
  token_hash TEXT PRIMARY KEY,
  github_id TEXT NOT NULL,
  login TEXT NOT NULL,
  expires INTEGER NOT NULL
);

CREATE INDEX editor_session_expiry ON editor_session(expires);

CREATE TABLE uploaded_media (
  key TEXT PRIMARY KEY,
  bytes INTEGER NOT NULL,
  mime TEXT NOT NULL
);
