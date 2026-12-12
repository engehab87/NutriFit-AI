-- NutriPlan AI - MySQL schema (InfinityFree compatible: InnoDB, utf8mb4, no JSON columns)
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(120) NOT NULL DEFAULT '',
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at DATETIME NOT NULL,
  trial_ends_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS profiles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  inputs_json MEDIUMTEXT NULL,
  calculations_json MEDIUMTEXT NULL,
  weekly_plan_json MEDIUMTEXT NULL,
  insights_json TEXT NULL,
  water_intake_ml INT NOT NULL DEFAULT 0,
  custom_food_logs_json MEDIUMTEXT NULL,
  payment_status ENUM('none','pending','approved') NOT NULL DEFAULT 'none',
  selected_plan VARCHAR(60) NULL,
  payment_proof_url VARCHAR(255) NULL,
  payment_proof_name VARCHAR(255) NULL,
  payment_submitted_at DATETIME NULL,
  trial_expired TINYINT(1) NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_user (user_id),
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS plans (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  source ENUM('gemini','local') NOT NULL DEFAULT 'gemini',
  plan_json MEDIUMTEXT NOT NULL,
  insights_json TEXT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_user_created (user_id, created_at),
  CONSTRAINT fk_plans_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  plan VARCHAR(60) NULL,
  amount DECIMAL(10,2) NULL,
  proof_url VARCHAR(255) NULL,
  proof_name VARCHAR(255) NULL,
  proof_data MEDIUMTEXT NULL,
  status ENUM('pending','approved','declined') NOT NULL DEFAULT 'pending',
  note VARCHAR(255) NULL,
  submitted_at DATETIME NOT NULL,
  reviewed_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_status (status),
  CONSTRAINT fk_payments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS settings (
  k VARCHAR(64) NOT NULL,
  v MEDIUMTEXT NULL,
  PRIMARY KEY (k)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO settings (k, v) VALUES ('instapay_address', 'nutriplan@instapay')
  ON DUPLICATE KEY UPDATE v = v;
INSERT INTO settings (k, v) VALUES ('instapay_mobile', '')
  ON DUPLICATE KEY UPDATE v = v;
INSERT INTO settings (k, v) VALUES ('instapay_account_name', 'NutriPlan AI')
  ON DUPLICATE KEY UPDATE v = v;

-- Doctor plan pricing requests (public "contact us for special pricing" form)
CREATE TABLE IF NOT EXISTS doctor_contact_requests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  clinic VARCHAR(160) NOT NULL DEFAULT '',
  phone VARCHAR(40) NOT NULL DEFAULT '',
  email VARCHAR(190) NOT NULL DEFAULT '',
  message TEXT NULL,
  lang VARCHAR(5) NOT NULL DEFAULT 'ar',
  mailed TINYINT(1) NOT NULL DEFAULT 0,
  mail_note VARCHAR(255) NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Promo / trial codes (added 12 December 2026)
-- users.trial_ends_at holds the end of the free trial once a code extends it.

CREATE TABLE IF NOT EXISTS promo_codes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(40) NOT NULL,
  account_type ENUM('any','individual','coach','doctor') NOT NULL DEFAULT 'any',
  days INT UNSIGNED NOT NULL,
  max_uses INT UNSIGNED NOT NULL DEFAULT 0,
  expires_at DATE NULL,
  disabled TINYINT(1) NOT NULL DEFAULT 0,
  note VARCHAR(160) NULL,
  created_at DATETIME NOT NULL,
  created_by INT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS promo_redemptions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL,
  days INT UNSIGNED NOT NULL,
  kind ENUM('trial','paid') NOT NULL,
  granted_until DATETIME NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_code_user (code_id, user_id),
  KEY idx_user (user_id),
  KEY idx_code (code_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
