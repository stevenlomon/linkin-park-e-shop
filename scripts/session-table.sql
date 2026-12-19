-- Shoppens egen server-session. Cookien innehåller bara detta slumpade id, *inte* användarens id.
-- Utan en rad här räknas cookien inte som inloggning, så ett ändrat värde loggar inte in någon annan.
CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
