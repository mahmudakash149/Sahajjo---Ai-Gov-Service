-- Sahajjo FR8-FR10: Verified Knowledge Base & Q&A Schema
-- Run once (safe to rerun): mysql -u root -p sahajjo < backend/database/qa_schema.sql

USE sahajjo;

CREATE TABLE IF NOT EXISTS service_records (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_id        INT UNSIGNED NOT NULL,
  case_type         ENUM('all','new','correction','renewal') NOT NULL DEFAULT 'all',
  record_type       VARCHAR(50)  NOT NULL,
  keywords          VARCHAR(500) NOT NULL,
  content_bn        TEXT         NOT NULL,
  content_en        TEXT         NOT NULL,
  source_name       VARCHAR(150) NOT NULL,
  official_link     VARCHAR(500) NOT NULL,
  verification_date DATE         NOT NULL,
  embedding         JSON         NULL,
  status            ENUM('active','archived') NOT NULL DEFAULT 'active',
  PRIMARY KEY (id),
  KEY idx_sr_service (service_id),
  CONSTRAINT fk_sr_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_answers (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       BIGINT UNSIGNED NOT NULL,
  question_text TEXT            NOT NULL,
  answer_text   TEXT            NOT NULL,
  is_verified   TINYINT(1)      NOT NULL DEFAULT 0,
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_aa_user (user_id),
  CONSTRAINT fk_aa_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS answer_sources (
  answer_id BIGINT UNSIGNED NOT NULL,
  record_id INT UNSIGNED    NOT NULL,
  PRIMARY KEY (answer_id, record_id),
  CONSTRAINT fk_as_answer FOREIGN KEY (answer_id) REFERENCES ai_answers (id) ON DELETE CASCADE,
  CONSTRAINT fk_as_record FOREIGN KEY (record_id) REFERENCES service_records (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS qa_feedback (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NOT NULL,
  answer_id   BIGINT UNSIGNED NULL,
  question    TEXT            NOT NULL,
  answer      TEXT            NOT NULL,
  reason      VARCHAR(500)    NULL,
  status      ENUM('pending','reviewed') NOT NULL DEFAULT 'pending',
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_qf_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
