-- PitonPont backend – MySQL/MariaDB séma (utf8mb4).
-- Futtatás: phpMyAdmin -> Import, vagy mysql < schema.sql
-- Biztonsági mentés migráció előtt: mysqldump / phpMyAdmin Export.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS classes (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  teacher_id    INT UNSIGNED NOT NULL,
  name          VARCHAR(100) NOT NULL,
  school_year   VARCHAR(20) NOT NULL DEFAULT '',
  archived      TINYINT(1) NOT NULL DEFAULT 0,
  created_at    DATETIME NOT NULL,
  UNIQUE KEY classes_teacher_name (teacher_id, name, school_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id                   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username             VARCHAR(40) NOT NULL,
  display_name         VARCHAR(80) NOT NULL,
  role                 ENUM('student','teacher','admin') NOT NULL DEFAULT 'student',
  password_hash        VARCHAR(255) NOT NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 1,
  active               TINYINT(1) NOT NULL DEFAULT 1,
  class_id             INT UNSIGNED NULL,
  email                VARCHAR(120) NULL,
  created_at           DATETIME NOT NULL,
  last_login_at        DATETIME NULL,
  UNIQUE KEY users_username (username),
  KEY users_class (class_id),
  CONSTRAINT users_class_fk FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Megjegyzés: a classes.teacher_id szándékosan nem FK a users felé (körkörös hivatkozás
-- miatt); a kód ellenőrzi, hogy a tanár létezzen és aktív legyen.

CREATE TABLE IF NOT EXISTS login_attempts (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username   VARCHAR(40) NOT NULL,
  ip         VARCHAR(45) NOT NULL,
  success    TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  KEY login_attempts_user (username, created_at),
  KEY login_attempts_ip (ip, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_log (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NULL,
  action     VARCHAR(60) NOT NULL,
  ip         VARCHAR(45) NOT NULL DEFAULT '',
  user_agent VARCHAR(255) NOT NULL DEFAULT '',
  details    TEXT NULL,
  created_at DATETIME NOT NULL,
  KEY audit_user (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS progress (
  user_id       INT UNSIGNED PRIMARY KEY,
  xp            INT NOT NULL DEFAULT 0,
  solved_count  INT NOT NULL DEFAULT 0,
  last_position VARCHAR(160) NULL,
  last_seen     DATETIME NULL,
  data          LONGTEXT NULL,
  updated_at    DATETIME NOT NULL,
  CONSTRAINT progress_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS practice_attempts (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      INT UNSIGNED NOT NULL,
  task_id      VARCHAR(80) NOT NULL,
  topic        VARCHAR(60) NOT NULL,
  misconception VARCHAR(80) NOT NULL DEFAULT '',
  level        TINYINT NOT NULL DEFAULT 1,
  correct      TINYINT(1) NOT NULL DEFAULT 0,
  hints_used   TINYINT NOT NULL DEFAULT 0,
  created_at   DATETIME NOT NULL,
  KEY practice_user_topic (user_id, topic, created_at),
  CONSTRAINT practice_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exams (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  teacher_id      INT UNSIGNED NOT NULL,
  class_id        INT UNSIGNED NOT NULL,
  title           VARCHAR(160) NOT NULL,
  config          TEXT NOT NULL,
  status          ENUM('draft','open','closed') NOT NULL DEFAULT 'open',
  results_visible TINYINT(1) NOT NULL DEFAULT 0,
  created_at      DATETIME NOT NULL,
  KEY exams_class (class_id),
  CONSTRAINT exams_teacher_fk FOREIGN KEY (teacher_id) REFERENCES users(id),
  CONSTRAINT exams_class_fk FOREIGN KEY (class_id) REFERENCES classes(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exam_sessions (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  exam_id             INT UNSIGNED NOT NULL,
  student_id          INT UNSIGNED NOT NULL,
  group_label         CHAR(1) NOT NULL DEFAULT 'A',
  seed                INT UNSIGNED NOT NULL,
  device_id           VARCHAR(80) NULL,
  started_at          DATETIME NOT NULL,
  expires_at          DATETIME NOT NULL,
  finished_at         DATETIME NULL,
  status              ENUM('in_progress','finished','auto_closed') NOT NULL DEFAULT 'in_progress',
  current_idx         INT NOT NULL DEFAULT 0,
  question_started_at DATETIME NULL,
  last_heartbeat      DATETIME NULL,
  heartbeats          INT NOT NULL DEFAULT 0,
  score               DECIMAL(8,2) NOT NULL DEFAULT 0,
  max_score           DECIMAL(8,2) NOT NULL DEFAULT 0,
  focus_events        INT NOT NULL DEFAULT 0,
  flagged             TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY exam_sessions_pair (exam_id, student_id),
  CONSTRAINT exam_sessions_exam_fk FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  CONSTRAINT exam_sessions_student_fk FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exam_questions (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id    INT UNSIGNED NOT NULL,
  idx           INT NOT NULL,
  template      VARCHAR(40) NOT NULL,
  params        TEXT NULL,
  prompt        TEXT NOT NULL,
  code          TEXT NULL,
  options       TEXT NULL,
  answer        TEXT NULL,
  answer_type   VARCHAR(10) NOT NULL DEFAULT 'choice',
  points        DECIMAL(5,2) NOT NULL DEFAULT 2,
  given_answer  TEXT NULL,
  answered_at   DATETIME NULL,
  earned        DECIMAL(5,2) NULL,
  is_correct    TINYINT(1) NULL,
  UNIQUE KEY exam_questions_idx (session_id, idx),
  CONSTRAINT exam_questions_session_fk FOREIGN KEY (session_id) REFERENCES exam_sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exam_events (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id INT UNSIGNED NOT NULL,
  type       VARCHAR(30) NOT NULL,
  at         DATETIME NOT NULL,
  ip         VARCHAR(45) NOT NULL DEFAULT '',
  details    VARCHAR(255) NULL,
  KEY exam_events_session (session_id, at),
  CONSTRAINT exam_events_session_fk FOREIGN KEY (session_id) REFERENCES exam_sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
