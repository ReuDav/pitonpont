-- PitonPont – adatbázis-séma (a mesterterv 4. fejezetének vázlata alapján).
-- Az MVP statikus: a haladás a böngésző localStorage-ában él (tanulo.js).
-- Ez a séma a későbbi szerveroldali szinkronhoz (tanári backend, osztályok, naplózás) készült,
-- PostgreSQL dialektusban. A kliensoldali modell mezői 1:1 megfeleltethetők neki.

CREATE TABLE users (
  id              BIGSERIAL PRIMARY KEY,
  display_name    VARCHAR(40) NOT NULL,           -- becenév; valódi név és e-mail nem kötelező
  role            VARCHAR(12) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
  class_code      VARCHAR(12),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen       DATE,
  xp              INTEGER NOT NULL DEFAULT 0,
  streak_current  INTEGER NOT NULL DEFAULT 0,
  streak_longest  INTEGER NOT NULL DEFAULT 0,
  streak_savers   SMALLINT NOT NULL DEFAULT 2 CHECK (streak_savers BETWEEN 0 AND 2),
  tutor_mode      VARCHAR(12) NOT NULL DEFAULT 'teljes' CHECK (tutor_mode IN ('teljes', 'hint', 'kikapcsolva'))
);

CREATE TABLE tracks (
  id              VARCHAR(32) PRIMARY KEY,        -- kezdo, karrier, erettsegi, agazati
  name            VARCHAR(80) NOT NULL,
  description     TEXT
);

CREATE TABLE lessons (
  id              VARCHAR(48) PRIMARY KEY,        -- pl. ciklus-osszegzes
  module_id       VARCHAR(32) NOT NULL,
  title           VARCHAR(120) NOT NULL,
  minutes         SMALLINT NOT NULL,
  concept_id      VARCHAR(32),
  year_tag        VARCHAR(32),
  topic_tag       VARCHAR(40),
  level_tag       VARCHAR(20),
  type_tags       TEXT[] NOT NULL DEFAULT '{}',   -- összegzés, megszámlálás, kiválogatás, ...
  content         JSONB NOT NULL                  -- a tízlépéses koreográfia adatai (leckek-*.js)
);

CREATE TABLE concepts (
  id              VARCHAR(32) PRIMARY KEY,        -- print, valtozo, feltetel, ciklus, ...
  name            VARCHAR(80) NOT NULL,
  english_term    VARCHAR(80),
  lesson_id       VARCHAR(48) REFERENCES lessons(id)
);

CREATE TABLE concept_prerequisites (
  concept_id      VARCHAR(32) REFERENCES concepts(id) ON DELETE CASCADE,
  prereq_id       VARCHAR(32) REFERENCES concepts(id) ON DELETE CASCADE,
  PRIMARY KEY (concept_id, prereq_id)
);

CREATE TABLE exercises (
  id              VARCHAR(64) PRIMARY KEY,        -- lecke:<id>, bank:<id>, projekt:<id>
  source          VARCHAR(12) NOT NULL CHECK (source IN ('lesson', 'bank', 'project', 'exam')),
  title           VARCHAR(160),
  statement       TEXT,
  topic_tag       VARCHAR(40),
  type_tag        VARCHAR(40),
  points          SMALLINT NOT NULL DEFAULT 2,
  difficulty      SMALLINT NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 3),
  visible_tests   JSONB NOT NULL DEFAULT '[]',
  hidden_tests    JSONB NOT NULL DEFAULT '[]'
);

CREATE TABLE attempts (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id     VARCHAR(64) NOT NULL,
  succeeded       BOOLEAN NOT NULL DEFAULT false,
  partial_score   NUMERIC(4,3) NOT NULL DEFAULT 0 CHECK (partial_score BETWEEN 0 AND 1),
  error_types     TEXT[] NOT NULL DEFAULT '{}',   -- pl. {IdokorlatError, KeyError}
  hints_used      SMALLINT NOT NULL DEFAULT 0,
  tutor_rounds    SMALLINT NOT NULL DEFAULT 0,
  xp_awarded      SMALLINT NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX attempts_user_idx ON attempts(user_id, exercise_id);

CREATE TABLE mastery (
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concept_id      VARCHAR(32) NOT NULL,
  score           SMALLINT NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 100),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, concept_id)
);

CREATE TABLE srs_cards (
  id              VARCHAR(64) PRIMARY KEY,        -- pl. elso-program-1
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question        TEXT NOT NULL,
  answer          TEXT NOT NULL,
  source          VARCHAR(120),
  topic_tag       VARCHAR(40),
  due_date        DATE NOT NULL,
  interval_days   SMALLINT NOT NULL DEFAULT 0,
  repetitions     SMALLINT NOT NULL DEFAULT 0,
  difficulty_hits SMALLINT NOT NULL DEFAULT 0,
  last_reviewed   DATE
);
CREATE INDEX srs_due_idx ON srs_cards(user_id, due_date);

CREATE TABLE classes (
  id              BIGSERIAL PRIMARY KEY,
  teacher_id      BIGINT NOT NULL REFERENCES users(id),
  name            VARCHAR(80) NOT NULL,
  invite_code     VARCHAR(12) NOT NULL UNIQUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE class_members (
  class_id        BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (class_id, user_id)
);

CREATE TABLE assignments (
  id              BIGSERIAL PRIMARY KEY,
  class_id        BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  exercise_id     VARCHAR(64) NOT NULL,
  due_date        DATE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ai_sessions (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id     VARCHAR(64),
  context_snapshot JSONB NOT NULL,                -- feladat, kód, hiba, tippszint (nincs nyers chatelőzmény)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ai_messages (
  id              BIGSERIAL PRIMARY KEY,
  session_id      BIGINT NOT NULL REFERENCES ai_sessions(id) ON DELETE CASCADE,
  role            VARCHAR(10) NOT NULL CHECK (role IN ('student', 'tutor')),
  content         TEXT NOT NULL,                  -- a modell kimenete guardrail-ellenőrzés után
  source          VARCHAR(10) NOT NULL DEFAULT 'local' CHECK (source IN ('local', 'llm')),
  tokens          INTEGER NOT NULL DEFAULT 0,     -- költségméréshez
  guard_result    VARCHAR(32),                    -- ok, megoldas-szivargas, nincs-kerdes, ...
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tanulói típushiba-profil (az AI-memória és a célzott gyakorlás alapja)
CREATE MATERIALIZED VIEW user_error_profile AS
SELECT user_id, unnest(error_types) AS error_type, count(*) AS hits, max(created_at) AS last_seen
FROM attempts
GROUP BY user_id, error_type;

CREATE TABLE solutions (
  id              BIGSERIAL PRIMARY KEY,
  exercise_id     VARCHAR(64) NOT NULL,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code            TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  reports         SMALLINT NOT NULL DEFAULT 0,
  UNIQUE (exercise_id, user_id, code)
);

CREATE TABLE solution_votes (
  solution_id     BIGINT NOT NULL REFERENCES solutions(id) ON DELETE CASCADE,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind            VARCHAR(10) NOT NULL CHECK (kind IN ('ertheto', 'otletes', 'gyors')),
  PRIMARY KEY (solution_id, user_id, kind)
);

CREATE TABLE questions (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
  title           VARCHAR(160) NOT NULL,
  body            TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  reports         SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE answers (
  id              BIGSERIAL PRIMARY KEY,
  question_id     BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
  body            TEXT NOT NULL,
  helpful         INTEGER NOT NULL DEFAULT 0,
  not_helpful     INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE diagnostic_results (
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concept_id      VARCHAR(32) NOT NULL,
  proved          BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, concept_id)
);

CREATE TABLE certificates (
  code            VARCHAR(16) PRIMARY KEY,        -- 8 jegyű ellenőrző kód (tanulo.js oklevelKod)
  user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
  display_name    VARCHAR(40) NOT NULL,
  xp              INTEGER NOT NULL,
  lessons_done    INTEGER NOT NULL,
  exercises_done  INTEGER NOT NULL,
  issued_on       DATE NOT NULL
);

CREATE TABLE portfolio_projects (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_key     VARCHAR(64) NOT NULL,           -- pl. projekt:bufenyugta
  title           VARCHAR(160) NOT NULL,
  code            TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE exam_sessions (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at      TIMESTAMPTZ NOT NULL,
  finished_at     TIMESTAMPTZ,
  points          NUMERIC(6,2) NOT NULL DEFAULT 0,
  max_points      NUMERIC(6,2) NOT NULL DEFAULT 0,
  task_ids        TEXT[] NOT NULL DEFAULT '{}'
);

-- Adatminimalizálás: a tanulótól csak becenevet kérünk; e-mail, cím, születési dátum nem kötelező.
-- Kiskorúak védelme: nincs hirdetés, nincs profilozás, a tutor naplója csak a költségméréshez tárol tokent.
