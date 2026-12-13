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

CREATE TABLE IF NOT EXISTS reference_books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  filename TEXT NOT NULL,
  paper TEXT,
  subject TEXT,
  total_pages INTEGER DEFAULT 0,
  chapters_count INTEGER DEFAULT 0,
  default_topics_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS reference_chapters (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES reference_books(id),
  book_title TEXT NOT NULL,
  book_category TEXT NOT NULL,
  ch_num TEXT,
  title TEXT NOT NULL,
  paper TEXT,
  subject TEXT,
  start_page INTEGER,
  end_page INTEGER,
  page_count INTEGER,
  offline_url TEXT NOT NULL,
  size_mb REAL DEFAULT 0,
  primary_micro_topic_id TEXT,
  micro_topic_ids_json TEXT NOT NULL DEFAULT '[]',
  core_summary TEXT,
  key_concepts_json TEXT NOT NULL DEFAULT '[]',
  prelims_facts_json TEXT NOT NULL DEFAULT '[]',
  mains_applications_json TEXT NOT NULL DEFAULT '[]',
  excerpt TEXT,
  full_text TEXT
);

CREATE TABLE IF NOT EXISTS sarrthi_resources (
  id TEXT PRIMARY KEY,
  batch TEXT NOT NULL,
  subject TEXT NOT NULL,
  unit_folder TEXT,
  lecture_title TEXT,
  title TEXT NOT NULL,
  kind TEXT NOT NULL,
  date_str TEXT,
  duration TEXT,
  pdf_url TEXT,
  offline_url TEXT,
  micro_topic_id TEXT,
  insights_json TEXT NOT NULL DEFAULT '{}',
  test_meta_json TEXT NOT NULL DEFAULT '{}',
  page_url TEXT
);

CREATE TABLE IF NOT EXISTS practice_mcqs (
  id TEXT PRIMARY KEY,
  source_book TEXT NOT NULL,
  chapter TEXT,
  number INTEGER,
  paper TEXT,
  subject TEXT,
  micro_topic_id TEXT,
  question TEXT NOT NULL,
  options_json TEXT NOT NULL DEFAULT '[]',
  answer TEXT,
  explanation TEXT
);

CREATE INDEX IF NOT EXISTS idx_ref_ch_topic ON reference_chapters(primary_micro_topic_id);
CREATE INDEX IF NOT EXISTS idx_ref_ch_book ON reference_chapters(book_id);
CREATE INDEX IF NOT EXISTS idx_sarrthi_subj ON sarrthi_resources(subject);
CREATE INDEX IF NOT EXISTS idx_sarrthi_topic ON sarrthi_resources(micro_topic_id);
