const bcrypt = require('bcryptjs');
const pool = require('./db');
const config = require('./config');
const {
  VERIFIED_DOCUMENTS,
  VERIFIED_FEES,
  VERIFIED_OFFICES,
  VERIFIED_SERVICE_OFFICES,
} = require('./data/verifiedChecklistData');
const {
  VERIFIED_PREREQUISITES,
  VERIFIED_PAYMENT_GUIDANCE,
} = require('./data/verifiedGuidanceExtras');
const { VERIFIED_SERVICE_RECORDS } = require('./data/verifiedKnowledgeBase');

const CREATE_USERS_TABLE = `
CREATE TABLE IF NOT EXISTS users (
  id                    BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  full_name             VARCHAR(100)     NOT NULL,
  phone                 VARCHAR(15)      NOT NULL,
  email                 VARCHAR(254)     NULL,
  password_hash         VARCHAR(255)     NOT NULL,
  preferred_language    ENUM('bn','en')  NOT NULL DEFAULT 'bn',
  role                  ENUM('citizen','admin') NOT NULL DEFAULT 'citizen',
  consent_given_at      DATETIME         NOT NULL,
  failed_login_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until          DATETIME         NULL,
  last_login_at         DATETIME         NULL,
  created_at            TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_phone (phone),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;
`;

const CREATE_OTP_TABLE = `
CREATE TABLE IF NOT EXISTS otp_codes (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  phone       VARCHAR(15)     NOT NULL,
  otp_hash    VARCHAR(255)    NOT NULL,
  expires_at  DATETIME        NOT NULL,
  consumed    BOOLEAN         NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_otp_phone_active (phone, consumed, expires_at)
) ENGINE=InnoDB;
`;

const CREATE_CATEGORIES_TABLE = `
CREATE TABLE IF NOT EXISTS service_categories (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name_bn        VARCHAR(100) NOT NULL,
  name_en        VARCHAR(100) NOT NULL,
  description_bn VARCHAR(255) NULL,
  description_en VARCHAR(255) NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_SERVICES_TABLE = `
CREATE TABLE IF NOT EXISTS services (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id    INT UNSIGNED NOT NULL,
  name_bn        VARCHAR(150) NOT NULL,
  name_en        VARCHAR(150) NOT NULL,
  description_bn VARCHAR(500) NOT NULL,
  description_en VARCHAR(500) NOT NULL,
  is_priority    TINYINT(1)   NOT NULL DEFAULT 0,
  status         ENUM('active','archived') NOT NULL DEFAULT 'active',
  PRIMARY KEY (id),
  KEY idx_services_category (category_id),
  CONSTRAINT fk_services_category FOREIGN KEY (category_id)
    REFERENCES service_categories (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_REQUESTS_TABLE = `
CREATE TABLE IF NOT EXISTS service_requests (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      BIGINT UNSIGNED NOT NULL,
  request_text TEXT            NOT NULL,
  language     VARCHAR(10)     NOT NULL DEFAULT 'bn',
  status       VARCHAR(30)     NOT NULL DEFAULT 'submitted',
  ai_diagnosis JSON            NULL,
  created_at   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_requests_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_DOCUMENTS_TABLE = `
CREATE TABLE IF NOT EXISTS request_documents (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id   BIGINT UNSIGNED NOT NULL,
  user_id      BIGINT UNSIGNED NOT NULL,
  doc_type     VARCHAR(50)     NOT NULL,
  file_name    VARCHAR(255)    NOT NULL,
  file_size    INT UNSIGNED    NOT NULL DEFAULT 0,
  mime_type    VARCHAR(100)    NOT NULL,
  s3_bucket    VARCHAR(100)    NOT NULL,
  s3_key       VARCHAR(500)    NOT NULL,
  ocr_data     JSON            NULL,
  created_at   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_docs_request (request_id),
  KEY idx_docs_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_DOC_REQUIREMENTS_TABLE = `
CREATE TABLE IF NOT EXISTS document_requirements (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_id       INT UNSIGNED NOT NULL,
  case_type        ENUM('all','new','correction','renewal') NOT NULL DEFAULT 'all',
  document_name_bn VARCHAR(255) NOT NULL,
  document_name_en VARCHAR(255) NOT NULL,
  is_mandatory     TINYINT(1)   NOT NULL DEFAULT 1,
  notes_bn         VARCHAR(500) NULL,
  notes_en         VARCHAR(500) NULL,
  PRIMARY KEY (id),
  KEY idx_doc_req_service_case (service_id, case_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_FEES_TABLE = `
CREATE TABLE IF NOT EXISTS fees (
  id               INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  service_id       INT UNSIGNED  NOT NULL,
  case_type        ENUM('all','new','correction','renewal') NOT NULL DEFAULT 'all',
  amount_bdt       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  fee_label_bn     VARCHAR(150)  NOT NULL,
  fee_label_en     VARCHAR(150)  NOT NULL,
  description_bn   VARCHAR(500)  NOT NULL,
  description_en   VARCHAR(500)  NOT NULL,
  source_name      VARCHAR(150)  NOT NULL,
  source_link      VARCHAR(500)  NOT NULL,
  last_verified_at DATE          NOT NULL,
  is_verified      TINYINT(1)    NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_fees_service_case (service_id, case_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_OFFICES_TABLE = `
CREATE TABLE IF NOT EXISTS offices (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name_bn      VARCHAR(200) NOT NULL,
  name_en      VARCHAR(200) NOT NULL,
  address_bn   VARCHAR(300) NOT NULL,
  address_en   VARCHAR(300) NOT NULL,
  district_bn  VARCHAR(100) NOT NULL,
  district_en  VARCHAR(100) NOT NULL,
  contact_info VARCHAR(200) NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_SERVICE_OFFICES_TABLE = `
CREATE TABLE IF NOT EXISTS service_offices (
  service_id INT UNSIGNED NOT NULL,
  office_id  INT UNSIGNED NOT NULL,
  PRIMARY KEY (service_id, office_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_SERVICE_RECORDS_TABLE = `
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
  KEY idx_sr_service (service_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_PREREQUISITES_TABLE = `
CREATE TABLE IF NOT EXISTS service_prerequisites (
  id                      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_id              INT UNSIGNED NOT NULL,
  case_type               ENUM('all','new','correction','renewal') NOT NULL DEFAULT 'all',
  prerequisite_service_id INT UNSIGNED NOT NULL,
  step_order              INT UNSIGNED NOT NULL DEFAULT 1,
  title_bn                VARCHAR(255) NOT NULL,
  title_en                VARCHAR(255) NOT NULL,
  reason_bn               VARCHAR(500) NOT NULL,
  reason_en               VARCHAR(500) NOT NULL,
  required_doc_bn         VARCHAR(300) NOT NULL,
  required_doc_en         VARCHAR(300) NOT NULL,
  official_link           VARCHAR(500) NOT NULL,
  steps_bn                JSON         NULL,
  steps_en                JSON         NULL,
  PRIMARY KEY (id),
  KEY idx_sp_service_case (service_id, case_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_PAYMENT_GUIDANCE_TABLE = `
CREATE TABLE IF NOT EXISTS payment_guidance (
  id                       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_id               INT UNSIGNED NOT NULL,
  case_type                ENUM('all','new','correction','renewal') NOT NULL DEFAULT 'all',
  fee_breakdown_bn         JSON         NOT NULL,
  fee_breakdown_en         JSON         NOT NULL,
  payment_methods_bn       JSON         NOT NULL,
  payment_methods_en       JSON         NOT NULL,
  payment_steps_bn         JSON         NOT NULL,
  payment_steps_en         JSON         NOT NULL,
  status_check_label_bn    VARCHAR(255) NOT NULL,
  status_check_label_en    VARCHAR(255) NOT NULL,
  status_check_url         VARCHAR(500) NOT NULL,
  troubleshooting_bn       VARCHAR(600) NOT NULL,
  troubleshooting_en       VARCHAR(600) NOT NULL,
  source_name              VARCHAR(150) NOT NULL,
  source_link              VARCHAR(500) NOT NULL,
  last_verified_at         DATE         NOT NULL,
  PRIMARY KEY (id),
  KEY idx_pg_service_case (service_id, case_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_AI_ANSWERS_TABLE = `
CREATE TABLE IF NOT EXISTS ai_answers (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       BIGINT UNSIGNED NOT NULL,
  question_text TEXT            NOT NULL,
  answer_text   TEXT            NOT NULL,
  is_verified   TINYINT(1)      NOT NULL DEFAULT 0,
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_aa_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_ANSWER_SOURCES_TABLE = `
CREATE TABLE IF NOT EXISTS answer_sources (
  answer_id BIGINT UNSIGNED NOT NULL,
  record_id INT UNSIGNED    NOT NULL,
  PRIMARY KEY (answer_id, record_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_QA_FEEDBACK_TABLE = `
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
`;

const CREATE_PLANS_TABLE = `
CREATE TABLE IF NOT EXISTS personal_plans (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id            BIGINT UNSIGNED NOT NULL,
  user_id               BIGINT UNSIGNED NOT NULL,
  service_id            INT UNSIGNED    NOT NULL,
  service_name_bn       VARCHAR(150)    NOT NULL,
  service_name_en       VARCHAR(150)    NOT NULL,
  case_type             VARCHAR(30)     NOT NULL DEFAULT 'new',
  progress_percent      TINYINT UNSIGNED NOT NULL DEFAULT 0,
  is_completed          TINYINT(1)      NOT NULL DEFAULT 0,
  reference_number      VARCHAR(100)    NULL,
  notifications_enabled TINYINT(1)      NOT NULL DEFAULT 1,
  created_at            TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_plan_request_user (request_id, user_id),
  KEY idx_plans_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_PLAN_STEPS_TABLE = `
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
`;

const CREATE_PLAN_REMINDERS_TABLE = `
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
`;

const SEED_CATEGORIES = [
  [1, 'পরিচয় ও নিবন্ধন', 'Identity & Registration', 'জন্ম, মৃত্যু ও জাতীয় পরিচয়পত্র সংক্রান্ত সেবা', 'Birth, death and national ID services'],
  [2, 'ভ্রমণ ও যানবাহন',  'Travel & Transport',      'পাসপোর্ট ও ড্রাইভিং লাইসেন্স সংক্রান্ত সেবা', 'Passport and driving license services'],
  [3, 'ভূমি সেবা',        'Land Services',           'জমির নামজারি ও ভূমি সংক্রান্ত সেবা', 'Land mutation and land-related services'],
  [4, 'ব্যবসা',           'Business',                'ট্রেড লাইসেন্স ও ব্যবসা নিবন্ধন সংক্রান্ত সেবা', 'Trade license and business registration']
];

const SEED_SERVICES = [
  [1, 1, 'জন্ম নিবন্ধন',       'Birth Registration',   'নতুন জন্ম নিবন্ধন করা বা জন্ম নিবন্ধন সনদ সংশোধন করা।', 'Register a new birth or correct a birth registration certificate.', 1],
  [2, 1, 'এনআইডি তথ্য সংশোধন', 'NID Correction',       'জাতীয় পরিচয়পত্রের নাম, ঠিকানা বা অন্য তথ্য সংশোধন করা।', 'Correct the name, address or other details on a National ID card.', 1],
  [3, 2, 'পাসপোর্ট সেবা',      'Passport Services',    'নতুন পাসপোর্টের আবেদন, নবায়ন বা তথ্য সংশোধন।', 'Apply for a new passport, renew it, or correct its details.', 1],
  [4, 3, 'ই-নামজারি',          'e-Mutation',           'জমির মালিকানা পরিবর্তনের পর অনলাইনে নামজারির আবেদন।', 'Apply online for land mutation after a change of ownership.', 1],
  [5, 4, 'ট্রেড লাইসেন্স',      'Trade License',        'ব্যবসা চালানোর জন্য নতুন ট্রেড লাইসেন্স বা নবায়ন।', 'Get a new trade license or renew one to run a business.', 1],
  [6, 1, 'মৃত্যু নিবন্ধন',      'Death Registration',   'মৃত্যুর ঘটনা নিবন্ধন করা ও মৃত্যু সনদ সংগ্রহ।', 'Register a death and obtain a death certificate.', 0],
  [7, 2, 'ড্রাইভিং লাইসেন্স',   'Driving License',      'নতুন ড্রাইভিং লাইসেন্স বা নবায়নের আবেদন।', 'Apply for a new driving license or renewal.', 0],
  [8, 4, 'টিআইএন নিবন্ধন',     'TIN Registration',     'কর শনাক্তকরণ নম্বর (TIN) পাওয়ার জন্য নিবন্ধন।', 'Register to get a Taxpayer Identification Number (TIN).', 0]
];

async function tableExists(tableName) {
  try {
    await pool.execute(`SELECT 1 FROM \`${tableName}\` LIMIT 0`);
    return true;
  } catch (err) {
    return false;
  }
}

async function ensureTable(tableName, createSql) {
  if (await tableExists(tableName)) {
    return true;
  }
  try {
    await pool.execute(createSql);
    return true;
  } catch (err) {
    if (
      err.errno === 1142 ||
      err.code === 'ER_TABLEACCESS_DENIED_ERROR' ||
      (err.message && err.message.includes('CREATE command denied'))
    ) {
      console.warn(
        `[initDb] Table '${tableName}' does not exist and database user lacks CREATE privilege. Please run database/schema.sql as MySQL root.`
      );
      return false;
    }
    console.warn(`[initDb] Could not ensure table '${tableName}':`, err.message);
    return false;
  }
}

async function ensureRequestsTable() {
  return ensureTable('service_requests', CREATE_REQUESTS_TABLE);
}

async function ensureDocumentsTable() {
  return ensureTable('request_documents', CREATE_DOCUMENTS_TABLE);
}

async function ensurePlansTables() {
  const p = await ensureTable('personal_plans', CREATE_PLANS_TABLE);
  const s = await ensureTable('plan_steps', CREATE_PLAN_STEPS_TABLE);
  const r = await ensureTable('plan_reminders', CREATE_PLAN_REMINDERS_TABLE);
  if (p) {
    try {
      await pool.execute('ALTER TABLE personal_plans ADD COLUMN is_completed TINYINT(1) NOT NULL DEFAULT 0');
    } catch (_) {
      // Column already exists
    }
  }
  return p && s && r;
}

async function initDatabase() {
  try {
    // 1. Ensure core auth & users tables
    await ensureTable('users', CREATE_USERS_TABLE);
    await ensureTable('otp_codes', CREATE_OTP_TABLE);

    // 2. Ensure categories & services tables
    await ensureTable('service_categories', CREATE_CATEGORIES_TABLE);
    await ensureTable('services', CREATE_SERVICES_TABLE);

    // 3. Seed default categories if empty
    if (await tableExists('service_categories')) {
      const [catRows] = await pool.execute('SELECT COUNT(*) AS count FROM service_categories');
      if (catRows[0].count === 0) {
        for (const cat of SEED_CATEGORIES) {
          await pool.execute(
            'INSERT IGNORE INTO service_categories (id, name_bn, name_en, description_bn, description_en) VALUES (?, ?, ?, ?, ?)',
            cat
          );
        }
      }
    }

    // 4. Seed default services if empty
    if (await tableExists('services')) {
      const [svcRows] = await pool.execute('SELECT COUNT(*) AS count FROM services');
      if (svcRows[0].count === 0) {
        for (const s of SEED_SERVICES) {
          await pool.execute(
            'INSERT IGNORE INTO services (id, category_id, name_bn, name_en, description_bn, description_en, is_priority) VALUES (?, ?, ?, ?, ?, ?, ?)',
            s
          );
        }
      }
    }

    // 5. Ensure service_requests & request_documents tables
    await ensureTable('service_requests', CREATE_REQUESTS_TABLE);
    await ensureTable('request_documents', CREATE_DOCUMENTS_TABLE);

    // 6. Ensure FR7 verified checklist tables and seed data
    await ensureTable('document_requirements', CREATE_DOC_REQUIREMENTS_TABLE);
    await ensureTable('fees', CREATE_FEES_TABLE);
    await ensureTable('offices', CREATE_OFFICES_TABLE);
    await ensureTable('service_offices', CREATE_SERVICE_OFFICES_TABLE);

    if (await tableExists('document_requirements')) {
      const [docRows] = await pool.execute('SELECT COUNT(*) AS count FROM document_requirements');
      if (docRows[0].count === 0) {
        for (const d of VERIFIED_DOCUMENTS) {
          await pool.execute(
            'INSERT IGNORE INTO document_requirements (id, service_id, case_type, document_name_bn, document_name_en, is_mandatory, notes_bn, notes_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            d
          );
        }
      }
    }

    if (await tableExists('fees')) {
      const [feeRows] = await pool.execute('SELECT COUNT(*) AS count FROM fees');
      if (feeRows[0].count === 0) {
        for (const f of VERIFIED_FEES) {
          await pool.execute(
            'INSERT IGNORE INTO fees (id, service_id, case_type, amount_bdt, fee_label_bn, fee_label_en, description_bn, description_en, source_name, source_link, last_verified_at, is_verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            f
          );
        }
      }
    }

    if (await tableExists('offices')) {
      const [officeRows] = await pool.execute('SELECT COUNT(*) AS count FROM offices');
      if (officeRows[0].count === 0) {
        for (const o of VERIFIED_OFFICES) {
          await pool.execute(
            'INSERT IGNORE INTO offices (id, name_bn, name_en, address_bn, address_en, district_bn, district_en, contact_info) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            o
          );
        }
      }
    }

    if (await tableExists('service_offices')) {
      const [soRows] = await pool.execute('SELECT COUNT(*) AS count FROM service_offices');
      if (soRows[0].count === 0) {
        for (const so of VERIFIED_SERVICE_OFFICES) {
          await pool.execute(
            'INSERT IGNORE INTO service_offices (service_id, office_id) VALUES (?, ?)',
            so
          );
        }
      }
    }

    // 7. Ensure FR8-FR10 verified knowledge base & Q&A tables
    await ensureTable('service_records', CREATE_SERVICE_RECORDS_TABLE);
    await ensureTable('ai_answers', CREATE_AI_ANSWERS_TABLE);
    await ensureTable('answer_sources', CREATE_ANSWER_SOURCES_TABLE);
    await ensureTable('qa_feedback', CREATE_QA_FEEDBACK_TABLE);

    // 8. Ensure FR16-FR19 personal plans, steps & reminders tables
    await ensurePlansTables();

    if (await tableExists('service_records')) {
      try {
        await pool.execute(
          "ALTER TABLE service_records ADD COLUMN status ENUM('active','archived') NOT NULL DEFAULT 'active'"
        );
      } catch (_) {
        // Column already exists or user lacks ALTER privilege
      }
      const [srRows] = await pool.execute('SELECT COUNT(*) AS count FROM service_records');
      if (srRows[0].count < VERIFIED_SERVICE_RECORDS.length) {
        for (const r of VERIFIED_SERVICE_RECORDS) {
          await pool.execute(
            'INSERT IGNORE INTO service_records (id, service_id, case_type, record_type, keywords, content_bn, content_en, source_name, official_link, verification_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [r.id, r.serviceId, r.caseType, r.recordType, r.keywords, r.contentBn, r.contentEn, r.sourceName, r.officialLink, r.verificationDate]
          );
        }
      }
    }

    // 8. Ensure FR28 prerequisites & FR29 payment guidance tables
    await ensureTable('service_prerequisites', CREATE_PREREQUISITES_TABLE);
    await ensureTable('payment_guidance', CREATE_PAYMENT_GUIDANCE_TABLE);

    if (await tableExists('service_prerequisites')) {
      const [spRows] = await pool.execute('SELECT COUNT(*) AS count FROM service_prerequisites');
      if (spRows[0].count === 0) {
        for (const p of VERIFIED_PREREQUISITES) {
          await pool.execute(
            `INSERT IGNORE INTO service_prerequisites
             (id, service_id, case_type, prerequisite_service_id, step_order, title_bn, title_en, reason_bn, reason_en, required_doc_bn, required_doc_en, official_link, steps_bn, steps_en)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              p.id, p.serviceId, p.caseType, p.prerequisiteServiceId, p.stepOrder,
              p.titleBn, p.titleEn, p.reasonBn, p.reasonEn, p.requiredDocBn, p.requiredDocEn, p.officialLink,
              JSON.stringify(p.stepsBn || []), JSON.stringify(p.stepsEn || []),
            ]
          );
        }
      }
    }

    if (await tableExists('payment_guidance')) {
      const [pgRows] = await pool.execute('SELECT COUNT(*) AS count FROM payment_guidance');
      if (pgRows[0].count === 0) {
        for (const g of VERIFIED_PAYMENT_GUIDANCE) {
          await pool.execute(
            `INSERT IGNORE INTO payment_guidance
             (service_id, case_type, fee_breakdown_bn, fee_breakdown_en, payment_methods_bn, payment_methods_en, payment_steps_bn, payment_steps_en, status_check_label_bn, status_check_label_en, status_check_url, troubleshooting_bn, troubleshooting_en, source_name, source_link, last_verified_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              g.serviceId,
              g.caseType,
              JSON.stringify(g.feeBreakdownBn),
              JSON.stringify(g.feeBreakdownEn),
              JSON.stringify(g.paymentMethods),
              JSON.stringify(g.paymentMethodsEn),
              JSON.stringify(g.paymentStepsBn),
              JSON.stringify(g.paymentStepsEn),
              g.statusCheckLabelBn,
              g.statusCheckLabelEn,
              g.statusCheckUrl,
              g.troubleshootingBn,
              g.troubleshootingEn,
              g.sourceName,
              g.sourceLink,
              g.lastVerifiedAt,
            ]
          );
        }
      }
    }

    console.log('[initDb] Database schema and tables verified successfully.');

    // 9. Optional configurable Admin account seeding (via backend/.env)
    const adminPhone = (process.env.ADMIN_PHONE || '').trim();
    const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();
    if (adminPhone && adminPassword && (await tableExists('users'))) {
      const adminName = (process.env.ADMIN_FULL_NAME || 'Sahajjo Admin').trim();
      const adminEmail = (process.env.ADMIN_EMAIL || '').trim() || null;
      const [existing] = await pool.execute('SELECT id, role FROM users WHERE phone = ? LIMIT 1', [adminPhone]);
      if (existing.length === 0) {
        const hash = await bcrypt.hash(adminPassword, config.bcryptRounds);
        await pool.execute(
          `INSERT INTO users (full_name, phone, email, password_hash, preferred_language, role, consent_given_at)
           VALUES (?, ?, ?, ?, 'bn', 'admin', UTC_TIMESTAMP())`,
          [adminName, adminPhone, adminEmail, hash]
        );
        console.log(`[initDb] Seeded admin account (${adminPhone}).`);
      } else if (existing[0].role !== 'admin') {
        await pool.execute("UPDATE users SET role = 'admin' WHERE id = ?", [existing[0].id]);
      }
    }

    return true;
  } catch (err) {
    console.warn('[initDb] Database initialization warning:', err.message);
    return false;
  }
}

module.exports = {
  initDatabase,
  ensureRequestsTable,
  ensureDocumentsTable,
  ensurePlansTables,
  CREATE_REQUESTS_TABLE,
  CREATE_DOCUMENTS_TABLE,
};
