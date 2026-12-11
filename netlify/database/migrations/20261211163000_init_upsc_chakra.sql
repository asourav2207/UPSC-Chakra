-- UPSC Chakra Relational Postgres Schema (Netlify Database / Supabase Compatible)
CREATE TABLE IF NOT EXISTS syllabus_topics (
  id TEXT PRIMARY KEY,
  paper TEXT NOT NULL,
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  paired_with TEXT,
  static_dynamic_split TEXT,
  weightage_note TEXT,
  book_chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
  sub_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pyq_questions (
  id INTEGER PRIMARY KEY,
  year INTEGER NOT NULL,
  paper TEXT NOT NULL,
  number TEXT,
  marks NUMERIC,
  subject TEXT NOT NULL,
  micro_topic_id TEXT REFERENCES syllabus_topics(id),
  sub_syllabus_point TEXT,
  question_type TEXT,
  difficulty TEXT,
  static_vs_dynamic TEXT,
  stem TEXT NOT NULL,
  statements JSONB NOT NULL DEFAULT '[]'::jsonb,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_url TEXT
);

CREATE TABLE IF NOT EXISTS current_affairs (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  url TEXT,
  pub_date TEXT,
  paper TEXT,
  subject TEXT,
  micro_topic_id TEXT REFERENCES syllabus_topics(id),
  mcq JSONB NOT NULL DEFAULT '{}'::jsonb,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS digital_magazines (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  title TEXT NOT NULL,
  issue_date TEXT,
  pages INTEGER DEFAULT 0,
  size_mb NUMERIC DEFAULT 0,
  pdf_url TEXT,
  offline_url TEXT,
  paper TEXT,
  subject TEXT,
  micro_topic_id TEXT REFERENCES syllabus_topics(id),
  excerpt TEXT
);

CREATE TABLE IF NOT EXISTS user_progress (
  user_key TEXT PRIMARY KEY,
  state JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id SERIAL PRIMARY KEY,
  job_type TEXT NOT NULL,
  status TEXT NOT NULL,
  records_processed INTEGER DEFAULT 0,
  details TEXT,
  ran_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
