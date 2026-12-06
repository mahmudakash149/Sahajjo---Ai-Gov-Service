-- Sahajjo FR7: Verified Document, Fee, and Office Checklist Schema
-- Run once (safe to rerun): mysql -u root -p sahajjo < backend/database/checklist_schema.sql

USE sahajjo;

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
  KEY idx_doc_req_service_case (service_id, case_type),
  CONSTRAINT fk_doc_req_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  KEY idx_fees_service_case (service_id, case_type),
  CONSTRAINT fk_fees_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS service_offices (
  service_id INT UNSIGNED NOT NULL,
  office_id  INT UNSIGNED NOT NULL,
  PRIMARY KEY (service_id, office_id),
  CONSTRAINT fk_so_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE,
  CONSTRAINT fk_so_office  FOREIGN KEY (office_id)  REFERENCES offices (id)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Verified Document Requirements for 5 Priority Services
INSERT IGNORE INTO document_requirements (id, service_id, case_type, document_name_bn, document_name_en, is_mandatory, notes_bn, notes_en) VALUES
  -- 1. Birth Registration (new & correction)
  (1,  1, 'new',        'হাসপাতালের জন্ম সনদ / টিকা কার্ড (ইপিআই)', 'Hospital Birth Certificate / EPI Vaccination Card', 1, 'জন্মের ৪৫ দিনের মধ্যে বিনামূল্যে নিবন্ধনের জন্য', 'Required for registration'),
  (2,  1, 'new',        'পিতা ও মাতার জাতীয় পরিচয়পত্র (NID) ও অনলাইন জন্ম নিবন্ধন', 'Parents NID & Online Birth Registration Certificates', 1, 'উভয়ের কপি সংযুক্ত করতে হবে', 'Copies of both parents required'),
  (3,  1, 'new',        'হোল্ডিং ট্যাক্স বা ইউটিলিটি বিলের কপি (ঠিকানার প্রমাণ)', 'Holding Tax Receipt or Utility Bill (Address Proof)', 1, 'স্থায়ী বা বর্তমান ঠিকানার জন্য', 'For address verification'),
  (4,  1, 'correction', 'মূল জন্ম নিবন্ধন সনদ (১৭-ডিজিট নম্বরসহ)', 'Original Birth Registration Certificate (with 17-digit number)', 1, 'অনলাইন যাচাইকৃত কপি', 'Online verified copy'),
  (5,  1, 'correction', 'বয়স বা নাম প্রমাণের দলিল (এসএসসি সনদ / এনআইডি / পাসপোর্ট)', 'Supporting Proof (SSC Certificate / NID / Passport)', 1, 'সংশোধনের ধরন অনুযায়ী প্রযোজ্য', 'Depends on field being corrected'),
  (6,  1, 'correction', 'পিতা-মাতার এনআইডি কপি', 'Parents NID Copies', 0, 'পিতা-মাতার নাম সংশোধনের ক্ষেত্রে আবশ্যক', 'Mandatory if correcting parent names'),

  -- 2. NID Correction
  (7,  2, 'correction', 'বর্তমান জাতীয় পরিচয়পত্র (NID) এর কপি', 'Current National ID (NID) Copy', 1, '১০ বা ১৭ ডিজিট নম্বর', '10 or 17 digit NID'),
  (8,  2, 'correction', 'এসএসসি বা সমমান পরীক্ষার সনদ / অনলাইন জন্ম সনদ', 'SSC or Equivalent Certificate / Online Birth Certificate', 1, 'নাম বা জন্ম তারিখ সংশোধনের জন্য', 'For name or DOB correction'),
  (9,  2, 'correction', 'বিদ্যুৎ/গ্যাস বিলের কপি বা বাড়িভাড়ার চুক্তিপত্র', 'Utility Bill Copy or Tenancy Agreement', 0, 'ঠিকানা পরিবর্তনের ক্ষেত্রে প্রযোজ্য (ফরম-১৩)', 'Required for address transfer (Form-13)'),
  (10, 2, 'new',        'অনলাইন জন্ম নিবন্ধন সনদ (১৭-ডিজিট)', 'Online Birth Registration Certificate (17-digit)', 1, 'নতুন ভোটার নিবন্ধনের জন্য', 'For new voter registration'),
  (11, 2, 'new',        'পিতা-মাতার এনআইডি ও নাগরিকত্ব সনদ', 'Parents NID & Citizenship Certificate', 1, 'ওয়ার্ড কাউন্সিলর/চেয়ারম্যান কর্তৃক সত্যায়িত', 'Attested by Ward Councilor/Chairman'),

  -- 3. Passport Services (new & renewal)
  (12, 3, 'new',        'জাতীয় পরিচয়পত্র (NID) বা অনলাইন জন্ম নিবন্ধন সনদ', 'National ID (NID) or Online Birth Registration Certificate', 1, '১৮+ বয়সীদের জন্য এনআইডি আবশ্যক', 'NID mandatory for 18+'),
  (13, 3, 'new',        'অনলাইন ই-পাসপোর্ট আবেদন সারসংক্ষেপ (Summary Sheet)', 'Online e-Passport Application Summary Sheet', 1, 'পোর্টাল থেকে প্রিন্ট করা কপি', 'Printed from epassport.gov.bd'),
  (14, 3, 'new',        'সরকারি ফি পরিশোধের চালান / পেমেন্ট স্লিপ', 'Government Fee Payment Challan / Slip', 1, 'এ-চালান বা ব্যাংক রসিদ', 'A-Challan or bank receipt'),
  (15, 3, 'renewal',    'পূর্ববর্তী মূল পাসপোর্ট ও ফটোকপি', 'Previous Original Passport & Photocopy', 1, 'তথ্য পাতার কপি সহ', 'Including bio-page copy'),
  (16, 3, 'renewal',    'জাতীয় পরিচয়পত্র (NID) এর মূল কপি ও ফটোকপি', 'Original NID & Photocopy', 1, 'তথ্য মিল যাচাইয়ের জন্য', 'For data matching'),
  (17, 3, 'correction', 'সংশোধিত এনআইডি ও পূর্ববর্তী পাসপোর্ট', 'Corrected NID & Previous Passport', 1, 'তথ্য সংশোধনের ক্ষেত্রে', 'For data correction'),

  -- 4. e-Mutation
  (18, 4, 'new',        'মূল বা সার্টিফাইড ক্রয়/হেবা/বণ্টন দলিলের কপি', 'Original or Certified Sale/Heba/Partition Deed', 1, 'সাব-রেজিস্ট্রি অফিস থেকে নিবন্ধিত', 'Registered deed copy'),
  (19, 4, 'new',        'সর্বশেষ খতিয়ান (সিএস/এসএ/আরএস/বিএস) এর কপি', 'Latest Khatian Copy (CS/SA/RS/BS)', 1, 'মালিকানা ধারাবাহিকতা প্রমাণের জন্য', 'Proof of ownership chain'),
  (20, 4, 'new',        'ভূমি উন্নয়ন কর (খাজনা) পরিশোধের হালনাগাদ দাখিলা', 'Up-to-date Land Development Tax (Khajna) Receipt', 1, 'সর্বশেষ অর্থবছরের দাখিলা', 'Latest fiscal year receipt'),
  (21, 4, 'new',        'আবেদনকারীর জাতীয় পরিচয়পত্র (NID) ও ১ কপি ছবি', 'Applicant NID & 1 Passport-size Photo', 1, 'অনলাইন আবেদনে আপলোডের জন্য', 'For online upload'),

  -- 5. Trade License (new & renewal)
  (22, 5, 'new',        'আবেদনকারীর জাতীয় পরিচয়পত্র (NID) ও ছবি', 'Applicant NID & Passport Photo', 1, 'ব্যবসার মালিকের তথ্য', 'Business owner details'),
  (23, 5, 'new',        'দোকান/অফিস ভাড়ার চুক্তিপত্র বা মালিকানার দলিল', 'Shop/Office Tenancy Agreement or Ownership Deed', 1, 'হোল্ডিং নম্বর ও হালনাগাদ কর রসিদসহ', 'With holding number & tax receipt'),
  (24, 5, 'renewal',    'পূর্ববর্তী বছরের মূল ট্রেড লাইসেন্স', 'Previous Year Original Trade License', 1, 'নবায়নের জন্য আবশ্যক', 'Required for renewal'),
  (25, 5, 'renewal',    'দোকান ভাড়ার হালনাগাদ রসিদ / আয়কর সনদ (প্রযোজ্য ক্ষেত্রে)', 'Updated Rent Receipt / TIN Certificate (if applicable)', 0, 'ব্যবসার ধরন অনুযায়ী', 'Depending on business type');

-- Verified Official Fees
INSERT IGNORE INTO fees (id, service_id, case_type, amount_bdt, fee_label_bn, fee_label_en, description_bn, description_en, source_name, source_link, last_verified_at, is_verified) VALUES
  (1, 1, 'new',        0.00,    'জন্মের ৪৫ দিন পর্যন্ত বিনামূল্যে (এরপর ২৫–৫০ টাকা)', 'Free within 45 days (BDT 25–50 after)', '০-৪৫ দিন: ফ্রি; ৪৫ দিন থেকে ৫ বছর: ২৫ টাকা; ৫ বছরের বেশি: ৫০ টাকা (বাংলাদেশ গেজেট অনুযায়ী)।', '0–45 days: Free; 45 days–5 years: BDT 25; Over 5 years: BDT 50 per Bangladesh Gazette.', 'BDRIS (Office of the Registrar General)', 'https://bdris.gov.bd', '2026-09-15', 1),
  (2, 1, 'correction', 100.00,  'জন্ম নিবন্ধন তথ্য সংশোধন ফি: ১০০ টাকা', 'Birth Certificate Correction Fee: BDT 100', 'জন্ম তারিখ ব্যতীত অন্যান্য তথ্য সংশোধন ৫০ টাকা এবং জন্ম তারিখ সংশোধন ১০০ টাকা।', 'BDT 50 for general info correction; BDT 100 for date of birth correction.', 'BDRIS (Office of the Registrar General)', 'https://bdris.gov.bd', '2026-09-15', 1),
  (3, 2, 'correction', 230.00,  'এনআইডি তথ্য সংশোধন (সাধারণ): ২৩০ টাকা', 'NID Info Correction (Regular): BDT 230', 'তথ্য সংশোধন ২৩০ টাকা (ভ্যাটসহ); জরুরি স্মার্ট কার্ড পুনঃমুদ্রণ ৩৪৫ টাকা। বিকাশ/রকেট/নগদ/সোনালী ব্যাংকে পরিশোধযোগ্য।', 'BDT 230 (incl. VAT) for info correction; BDT 345 for urgent smart card reissue via bKash/Nagad/Sonali Bank.', 'Bangladesh Election Commission (NIDW)', 'https://services.nidw.gov.bd', '2026-09-20', 1),
  (4, 2, 'new',        0.00,    'নতুন ভোটার নিবন্ধন: সম্পূর্ণ বিনামূল্যে', 'New Voter Registration: Free', 'নতুন এনআইডি নিবন্ধনে কোনো সরকারি ফি লাগে না।', 'No government fee is charged for new voter/NID registration.', 'Bangladesh Election Commission (NIDW)', 'https://services.nidw.gov.bd', '2026-09-20', 1),
  (5, 3, 'new',        4025.00, '৪৮ পাতা, ৫ বছর (সাধারণ ডেলিভারি): ৪,০২৫ টাকা', '48 Pages, 5 Years (Regular): BDT 4,025', '১৫% ভ্যাটসহ ৪,০২৫ টাকা (এক্সপ্রেস ৬,৩২৫ টাকা; সুপার এক্সপ্রেস ৮,৬২৫ টাকা)। ১০ বছর মেয়াদি ৪৮ পাতা সাধারণ: ৫,৭৫০ টাকা।', 'BDT 4,025 incl. 15% VAT (Express: BDT 6,325; Super Express: BDT 8,625). 10-year 48-page Regular: BDT 5,750.', 'Department of Immigration & Passports', 'https://www.epassport.gov.bd/instructions/passport-fees', '2026-09-22', 1),
  (6, 3, 'renewal',    4025.00, 'ই-পাসপোর্ট নবায়ন (৪৮ পাতা, ৫ বছর): ৪,০২৫ টাকা', 'e-Passport Renewal (48 Pages, 5 Years): BDT 4,025', 'নবায়নের ক্ষেত্রেও মেয়াদ ও পাতা অনুযায়ী সরকারি ফি প্রযোজ্য (ভ্যাটসহ)।', 'Standard government fee applies based on validity and page count (incl. VAT).', 'Department of Immigration & Passports', 'https://www.epassport.gov.bd/instructions/passport-fees', '2026-09-22', 1),
  (7, 4, 'new',        1170.00, 'মোট সরকারি নামজারি ফি: ১,১৭০ টাকা', 'Total Govt Mutation Fee: BDT 1,170', 'আবেদন কোর্ট ফি ২০ টাকা + নোটিশ জারি ফি ৫০ টাকা + রেকর্ড সংশোধন ফি ১,০০০ টাকা + খতিয়ান সরবরাহ ফি ১০০ টাকা = ১,১৭০ টাকা।', 'Court fee BDT 20 + Notice fee BDT 50 + Record correction BDT 1,000 + Khatian fee BDT 100 = Total BDT 1,170.', 'Ministry of Land (e-Mutation)', 'https://mutation.land.gov.bd', '2026-09-18', 1),
  (8, 5, 'new',        500.00,  'ট্রেড লাইসেন্স আবেদন ফি: ৫০০ – ২,৫০০+ টাকা (ব্যবসার ধরনভেদে)', 'Trade License Fee: BDT 500 – 2,500+ (by business type)', 'সিটি কর্পোরেশন/পৌরসভা ভেদে সাইনবোর্ড কর ও ১৫% ভ্যাটসহ ব্যবসার শ্রেণি অনুযায়ী নির্ধারিত হয়।', 'Varies by business category, signboard tax, and 15% VAT per City Corporation/Municipality schedule.', 'Dhaka North City Corporation / BIDA', 'https://dncc.gov.bd', '2026-09-10', 1),
  (9, 5, 'renewal',    500.00,  'বার্ষিক নবায়ন ফি: ব্যবসার শ্রেণি অনুযায়ী ৫০০+ টাকা', 'Annual Renewal Fee: BDT 500+ by category', 'নির্ধারিত সময়ের পর নবায়ন করলে মাসিক সারচার্জ প্রযোজ্য হতে পারে।', 'Late renewal may incur a monthly surcharge.', 'Dhaka North City Corporation / BIDA', 'https://dncc.gov.bd', '2026-09-10', 1);

-- Verified Offices
INSERT IGNORE INTO offices (id, name_bn, name_en, address_bn, address_en, district_bn, district_en, contact_info) VALUES
  (1, 'ইউনিয়ন পরিষদ / পৌরসভা / সিটি কর্পোরেশন আঞ্চলিক কার্যালয়', 'Union Parishad / Municipality / City Corporation Regional Office', 'আপনার বর্তমান বা স্থায়ী ঠিকানার সংশ্লিষ্ট ওয়ার্ড/ইউনিয়ন কার্যালয়', 'Respective Ward/Union office of your permanent or present address', 'সারা বাংলাদেশ', 'All Districts', '16163 (জন্ম নিবন্ধন হেল্পলাইন)'),
  (2, 'উপজেলা / থানা নির্বাচন অফিস', 'Upazila / Thana Election Office', 'সংশ্লিষ্ট উপজেলা/থানা নির্বাচন কর্মকর্তার কার্যালয় বা নির্বাচন ভবন, আগারগাঁও', 'Respective Upazila/Thana Election Office or Nirbachan Bhaban, Agargaon', 'ঢাকা / সারা বাংলাদেশ', 'Dhaka / All Districts', '105 (এনআইডি হেল্পলাইন)'),
  (3, 'আঞ্চলিক পাসপোর্ট অফিস', 'Regional Passport Office', 'আগারগাঁও, ঢাকা (অথবা সংশ্লিষ্ট জেলার আঞ্চলিক পাসপোর্ট অফিস)', 'Agargaon, Dhaka (or respective District Regional Passport Office)', 'ঢাকা / সারা বাংলাদেশ', 'Dhaka / All Districts', '16445 (ই-পাসপোর্ট হেল্পলাইন)'),
  (4, 'উপজেলা ভূমি অফিস (এসিল্যান্ড অফিস)', 'Upazila Land Office (AC Land Office)', 'সংশ্লিষ্ট মৌজা/উপজেলার সহকারী কমিশনার (ভূমি) কার্যালয়', 'Assistant Commissioner (Land) Office of the respective Upazila', 'সারা বাংলাদেশ', 'All Districts', '16122 (ভূমি সেবা হেল্পলাইন)'),
  (5, 'সিটি কর্পোরেশন / পৌরসভা / ইউনিয়ন পরিষদ কার্যালয়', 'City Corporation / Municipality / Union Parishad Office', 'ব্যবসা প্রতিষ্ঠানের অবস্থানের সংশ্লিষ্ট আঞ্চলিক কার্যালয়', 'Regional office covering the business location', 'সারা বাংলাদেশ', 'All Districts', '333 (সরকারি তথ্য সেবা)');

INSERT IGNORE INTO service_offices (service_id, office_id) VALUES
  (1, 1),
  (2, 2),
  (3, 3),
  (4, 4),
  (5, 5);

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
