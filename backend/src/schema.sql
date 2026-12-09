-- PoshanBuddy database schema (PostgreSQL). Idempotent: safe to run repeatedly.

CREATE TABLE IF NOT EXISTS centres (
  id            SERIAL PRIMARY KEY,
  centre_name   TEXT NOT NULL,
  location_area TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('child','parent','worker','admin')),
  phone_email   TEXT NOT NULL UNIQUE,            -- login id: phone, email, or child username
  password_hash TEXT NOT NULL,                   -- bcrypt hash (password, or PIN for children)
  language      TEXT NOT NULL DEFAULT 'en-IN',   -- BCP-47 code
  centre_id     INT REFERENCES centres(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS children (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  age        INT NOT NULL CHECK (age BETWEEN 3 AND 6),
  sex        TEXT NOT NULL CHECK (sex IN ('girl','boy','other')),
  centre_id  INT REFERENCES centres(id) ON DELETE SET NULL,
  parent_id  INT REFERENCES users(id) ON DELETE SET NULL,
  user_id    INT REFERENCES users(id) ON DELETE SET NULL,  -- the child's own (PIN) login
  avatar     TEXT NOT NULL DEFAULT '🦁',
  points     INT NOT NULL DEFAULT 0,                        -- learning points (never health metrics)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_children_centre ON children(centre_id);
CREATE INDEX IF NOT EXISTS idx_children_parent ON children(parent_id);

CREATE TABLE IF NOT EXISTS lessons (
  id          SERIAL PRIMARY KEY,
  title       TEXT NOT NULL,
  topic       TEXT NOT NULL,
  age_group   TEXT NOT NULL DEFAULT '3-6',
  content_url TEXT,                -- optional image/media (e.g. Supabase Storage public URL)
  body        TEXT NOT NULL DEFAULT '',
  emoji       TEXT NOT NULL DEFAULT '📚'
);

CREATE TABLE IF NOT EXISTS questions (
  id             SERIAL PRIMARY KEY,
  lesson_id      INT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  question_text  TEXT NOT NULL,
  options        JSONB NOT NULL,    -- ["A","B","C"]
  correct_answer TEXT NOT NULL,     -- must equal one of the options
  explanation    TEXT NOT NULL DEFAULT '',
  emoji          TEXT NOT NULL DEFAULT '❓'
);
CREATE INDEX IF NOT EXISTS idx_questions_lesson ON questions(lesson_id);

-- Each lesson has one quiz, so quiz_id references lessons(id).
CREATE TABLE IF NOT EXISTS quiz_results (
  id       SERIAL PRIMARY KEY,
  child_id INT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  quiz_id  INT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  score    INT NOT NULL,
  total    INT NOT NULL,
  date     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_quiz_results_child ON quiz_results(child_id, date DESC);

CREATE TABLE IF NOT EXISTS badges (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  criteria    JSONB NOT NULL,       -- e.g. {"type":"quiz_count","value":5}
  icon        TEXT NOT NULL DEFAULT '⭐'
);

CREATE TABLE IF NOT EXISTS child_badges (
  child_id  INT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  badge_id  INT NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (child_id, badge_id)
);

CREATE TABLE IF NOT EXISTS recipes (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  ingredients  JSONB NOT NULL,      -- ["1 cup ragi flour", ...]
  instructions TEXT NOT NULL,
  language     TEXT NOT NULL DEFAULT 'en',
  image_url    TEXT,
  emoji        TEXT NOT NULL DEFAULT '🍲',
  prep_minutes INT NOT NULL DEFAULT 15
);

CREATE TABLE IF NOT EXISTS food_items (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,        -- Fruit, Vegetable, Grain & Millet, Protein, Dairy, Treat
  plate_group TEXT NOT NULL CHECK (plate_group IN ('grains','protein','vegetables','fruits','dairy','treats')),
  image_url   TEXT,
  emoji       TEXT NOT NULL DEFAULT '🍽️',
  local_names JSONB NOT NULL DEFAULT '{}'::jsonb,   -- {"hi":"केला","kn":"ಬಾಳೆಹಣ್ಣು",...}
  note        TEXT NOT NULL DEFAULT '',             -- kid-friendly fun fact
  in_game     BOOLEAN NOT NULL DEFAULT true         -- has a unique emoji, safe for the recognition game
);

CREATE TABLE IF NOT EXISTS habits (
  id         SERIAL PRIMARY KEY,
  child_id   INT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  habit_type TEXT NOT NULL,
  date       DATE NOT NULL,
  completed  BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (child_id, habit_type, date)
);

CREATE TABLE IF NOT EXISTS progress (
  child_id      INT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  topic         TEXT NOT NULL,
  mastery_level INT NOT NULL CHECK (mastery_level BETWEEN 0 AND 100),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (child_id, topic)
);

-- Results of the non-quiz games (food recognition, healthy plate, story).
CREATE TABLE IF NOT EXISTS activities (
  id             SERIAL PRIMARY KEY,
  child_id       INT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  activity_type  TEXT NOT NULL CHECK (activity_type IN ('food_game','plate','story')),
  score          INT NOT NULL,
  total          INT NOT NULL,
  points_awarded INT NOT NULL DEFAULT 0,
  detail         JSONB,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_activities_child ON activities(child_id, created_at DESC);

CREATE TABLE IF NOT EXISTS stories (
  id         SERIAL PRIMARY KEY,
  title      TEXT NOT NULL,
  emoji      TEXT NOT NULL DEFAULT '📖',
  start_node TEXT NOT NULL,
  nodes      JSONB NOT NULL         -- {"start":{"text":"..","choices":[{"text","next","healthy","feedback"}]}, "end":{"ending":true,"text":".."}}
);

-- Lessons a worker assigns to the whole class (child_id NULL) or to one child.
CREATE TABLE IF NOT EXISTS assignments (
  id          SERIAL PRIMARY KEY,
  centre_id   INT NOT NULL REFERENCES centres(id) ON DELETE CASCADE,
  lesson_id   INT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  child_id    INT REFERENCES children(id) ON DELETE CASCADE,
  assigned_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_assignment ON assignments(centre_id, lesson_id, COALESCE(child_id, 0));
