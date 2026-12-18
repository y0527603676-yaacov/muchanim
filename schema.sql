CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, amount REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', return_key TEXT NOT NULL UNIQUE, token_hash TEXT, link_token TEXT,
  provider_ref TEXT, vid TEXT NOT NULL DEFAULT '', ref_by TEXT NOT NULL DEFAULT '', ref_code TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL, paid_at TEXT, expires_at TEXT,
  utm_source TEXT NOT NULL DEFAULT '', utm_medium TEXT NOT NULL DEFAULT '', utm_campaign TEXT NOT NULL DEFAULT '', click TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS orders_token ON orders (token_hash);
CREATE INDEX IF NOT EXISTS orders_email ON orders (email);
CREATE TABLE IF NOT EXISTS results (
  id TEXT PRIMARY KEY, order_id TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, sec TEXT NOT NULL DEFAULT '',
  score INTEGER NOT NULL, total INTEGER NOT NULL, by_sec TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS results_order ON results (order_id, created_at);
CREATE TABLE IF NOT EXISTS events (name TEXT NOT NULL, vid TEXT NOT NULL DEFAULT '', day TEXT NOT NULL, extra TEXT NOT NULL DEFAULT '', ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS events_ts ON events (ts, name);
CREATE TABLE IF NOT EXISTS attempts (key TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS attempts_key ON attempts (key, ts);
CREATE TABLE IF NOT EXISTS refs (code TEXT NOT NULL, friend_vid TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (code, friend_vid));
CREATE INDEX IF NOT EXISTS events_done ON events (name, vid);
CREATE TABLE IF NOT EXISTS shares (vid TEXT PRIMARY KEY, code TEXT NOT NULL, steps INTEGER NOT NULL DEFAULT 0, sim_at TEXT, full_at TEXT, email TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS shares_code ON shares (code);
CREATE TABLE IF NOT EXISTS ref_opens (code TEXT NOT NULL, friend_vid TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (code, friend_vid));
