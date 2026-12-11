PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS syllabus_topics (
  id TEXT PRIMARY KEY,
  paper TEXT NOT NULL,
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  paired_with TEXT,
  static_dynamic_split TEXT,
  weightage_note TEXT,
  book_chapters_json TEXT NOT NULL DEFAULT '[]',
  sub_points_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pyq_questions (
  id INTEGER PRIMARY KEY,
  year INTEGER NOT NULL,
  paper TEXT NOT NULL,
  number TEXT,
  marks REAL,
  subject TEXT NOT NULL,
  micro_topic_id TEXT REFERENCES syllabus_topics(id),
  sub_syllabus_point TEXT,
  question_type TEXT,
  difficulty TEXT,
  static_vs_dynamic TEXT,
  stem TEXT NOT NULL,
  statements_json TEXT NOT NULL DEFAULT '[]',
  options_json TEXT NOT NULL DEFAULT '[]',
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
  mcq_json TEXT NOT NULL DEFAULT '{}',
  fetched_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS digital_magazines (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  title TEXT NOT NULL,
  issue_date TEXT,
  pages INTEGER DEFAULT 0,
  size_mb REAL DEFAULT 0,
  pdf_url TEXT,
  offline_url TEXT,
  paper TEXT,
  subject TEXT,
  micro_topic_id TEXT REFERENCES syllabus_topics(id),
  excerpt TEXT
);

CREATE TABLE IF NOT EXISTS offline_artifacts (
  url TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  filename TEXT NOT NULL,
  title TEXT,
  paper TEXT,
  year TEXT,
  topper TEXT,
  size_mb REAL DEFAULT 0,
  source TEXT
);

CREATE TABLE IF NOT EXISTS user_progress (
  user_key TEXT PRIMARY KEY,
  state_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_type TEXT NOT NULL,
  status TEXT NOT NULL,
  records_processed INTEGER DEFAULT 0,
  details TEXT,
  ran_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pyq_year_paper ON pyq_questions(year, paper);
CREATE INDEX IF NOT EXISTS idx_pyq_topic ON pyq_questions(micro_topic_id);
CREATE INDEX IF NOT EXISTS idx_ca_topic ON current_affairs(micro_topic_id);
CREATE INDEX IF NOT EXISTS idx_ca_category ON current_affairs(category);
