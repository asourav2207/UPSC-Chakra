-- Separate Encrypted Authentication & Credential Store (`db/upsc_auth.db`)
-- Isolated from study/knowledge SQLite (`db/upsc_chakra.db`).
-- All PII (email, mobile, Sarrthi ID) is AES-256-GCM encrypted at rest; passwords use scrypt.

CREATE TABLE IF NOT EXISTS auth_users (
  id TEXT PRIMARY KEY,
  primary_method TEXT NOT NULL,           -- email | mobile | gmail | sarrthi
  identifier_hmac TEXT NOT NULL UNIQUE,   -- HMAC-SHA256 blind index for lookup
  email_enc TEXT,
  mobile_enc TEXT,
  sarrthi_id_enc TEXT,
  password_hash TEXT,                     -- scrypt$N$r$p$salt$derived
  display_name TEXT NOT NULL,
  profile_json TEXT NOT NULL,             -- personalization preferences JSON
  failed_attempts INTEGER DEFAULT 0,
  locked_until TEXT,
  created_at TEXT NOT NULL,
  last_login_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_otps (
  challenge_id TEXT PRIMARY KEY,
  identifier_hmac TEXT NOT NULL,
  purpose TEXT NOT NULL,                  -- login | reset | gmail
  otp_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER DEFAULT 0,
  used INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  event TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL
);
