-- TaskFlow database schema
-- Runs automatically the FIRST time the postgres container starts with an
-- empty volume (files in /docker-entrypoint-initdb.d). If the volume already
-- has data, this script is skipped - that is how persistence works.
CREATE TABLE IF NOT EXISTS tasks (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(120) NOT NULL,
  course      VARCHAR(60)  NOT NULL,
  priority    VARCHAR(10)  NOT NULL DEFAULT 'medium'
              CHECK (priority IN ('low', 'medium', 'high')),
  done        BOOLEAN      NOT NULL DEFAULT FALSE,
  due_date    DATE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

INSERT INTO tasks (title, course, priority, done, due_date) VALUES
  ('Write Dockerfiles for all three tiers', 'CSC418 DevOps',    'high',   TRUE,  '2026-12-20'),
  ('Prepare for DevOps viva',               'CSC418 DevOps',    'high',   FALSE, '2026-12-23'),
  ('Revise SQL joins for quiz',             'Database Systems', 'medium', FALSE, '2026-12-28'),
  ('Submit software design document',       'Software Design',  'low',    FALSE, NULL);
