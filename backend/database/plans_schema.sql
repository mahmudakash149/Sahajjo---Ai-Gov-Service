-- Sahajjo FR16-FR19: Personal Plan, Plan Steps & Reminders Schema
-- Run once (safe to rerun): mysql -u root -p sahajjo < backend/database/plans_schema.sql

USE sahajjo;

CREATE TABLE IF NOT EXISTS personal_plans (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id       BIGINT UNSIGNED NOT NULL,
  user_id          BIGINT UNSIGNED NOT NULL,
  service_id       INT UNSIGNED    NOT NULL,
  service_name_bn  VARCHAR(150)    NOT NULL,
  service_name_en  VARCHAR(150)    NOT NULL,
  case_type        VARCHAR(30)     NOT NULL DEFAULT 'new',
  progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
  reference_number VARCHAR(100)    NULL,
  notifications_enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at       TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_plan_request_user (request_id, user_id),
  KEY idx_plans_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plan_steps (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  plan_id            BIGINT UNSIGNED NOT NULL,
  step_order         INT UNSIGNED    NOT NULL,
  title_bn           VARCHAR(255)    NOT NULL,
  title_en           VARCHAR(255)    NOT NULL,
  description_bn     TEXT            NOT NULL,
  description_en     TEXT            NOT NULL,
  portal_url         VARCHAR(500)    NULL,
  depends_on_step_id BIGINT UNSIGNED NULL,
  is_completed       TINYINT(1)      NOT NULL DEFAULT 0,
  completed_at       DATETIME        NULL,
  due_date           DATE            NULL,
  PRIMARY KEY (id),
  KEY idx_steps_plan (plan_id),
  CONSTRAINT fk_steps_plan FOREIGN KEY (plan_id) REFERENCES personal_plans (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plan_reminders (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  plan_id     BIGINT UNSIGNED NOT NULL,
  step_id     BIGINT UNSIGNED NOT NULL,
  user_id     BIGINT UNSIGNED NOT NULL,
  message_bn  VARCHAR(500)    NOT NULL,
  message_en  VARCHAR(500)    NOT NULL,
  remind_at   DATE            NOT NULL,
  status      ENUM('pending','acknowledged','dismissed') NOT NULL DEFAULT 'pending',
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_rem_user (user_id),
  KEY idx_rem_plan (plan_id),
  CONSTRAINT fk_rem_plan FOREIGN KEY (plan_id) REFERENCES personal_plans (id) ON DELETE CASCADE,
  CONSTRAINT fk_rem_step FOREIGN KEY (step_id) REFERENCES plan_steps (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
