-- جدول کاربران
CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY,
  username TEXT NOT NULL,
  money INTEGER DEFAULT 1000,
  bank_money INTEGER DEFAULT 0,
  points REAL DEFAULT 0,
  inventory TEXT DEFAULT '{}',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- جدول کارهای فعال
CREATE TABLE IF NOT EXISTS active_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  job_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  words TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- جدول cooldown کار
CREATE TABLE IF NOT EXISTS job_cooldown (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  job_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- جدول سرقت
CREATE TABLE IF NOT EXISTS theft_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  success INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- جدول مالکان گروه
CREATE TABLE IF NOT EXISTS group_owners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id INTEGER NOT NULL UNIQUE,
  owner_id INTEGER NOT NULL,
  owner_username TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- جدول تراکنش‌های بانکی
CREATE TABLE IF NOT EXISTS bank_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL, -- 'deposit' or 'withdraw'
  amount INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- ایجاد ایندکس برای جستجو سریع‌تر
CREATE INDEX IF NOT EXISTS idx_user_id ON active_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_job_user ON job_cooldown(user_id);
CREATE INDEX IF NOT EXISTS idx_theft_user ON theft_log(user_id);
CREATE INDEX IF NOT EXISTS idx_bank_trans ON bank_transactions(user_id);