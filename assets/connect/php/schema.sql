-- Tables of the back office. MySQL 8 or MariaDB 10.4 and newer. setup.php runs this file.
-- Money is kept in hundredths as a whole number. Text that people read is kept twice: English and Khmer (the same in both when only one is known).

CREATE TABLE IF NOT EXISTS bo_staff (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL, name_km VARCHAR(100) NOT NULL,
  login VARCHAR(40) NOT NULL UNIQUE,
  pass_hash VARCHAR(255) NOT NULL, pin_hash VARCHAR(255) NULL,
  role TINYINT UNSIGNED NOT NULL,                 -- place in "roles" of backoffice.json, 0 is the owner
  branch TINYINT UNSIGNED NULL,                   -- place in "branches", NULL sees every branch
  active TINYINT(1) NOT NULL DEFAULT 1,
  seen_at DATETIME NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_tries (              -- wrong sign-ins, per name and per device address
  id VARCHAR(80) PRIMARY KEY, fails INT UNSIGNED NOT NULL DEFAULT 0, locked_until DATETIME NULL, last_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_records (            -- the main list: dishes, products, patients, students, customers
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL, name_km VARCHAR(150) NOT NULL,
  category TINYINT UNSIGNED NOT NULL, amount_cents BIGINT NOT NULL DEFAULT 0, number INT NOT NULL DEFAULT 0, status TINYINT UNSIGNED NOT NULL DEFAULT 0,
  note VARCHAR(1000) NOT NULL DEFAULT '', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, deleted_at DATETIME NULL,
  KEY live (deleted_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_record_months (      -- the small chart on one record: a number for each month. Fill it from your own sales or visits.
  record_id INT UNSIGNED NOT NULL, month DATE NOT NULL, number INT NOT NULL DEFAULT 0,
  PRIMARY KEY (record_id, month), CONSTRAINT bo_months_record FOREIGN KEY (record_id) REFERENCES bo_records (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_tasks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  text VARCHAR(200) NOT NULL, text_km VARCHAR(200) NOT NULL, staff_id INT UNSIGNED NOT NULL, branch TINYINT UNSIGNED NULL,
  due DATE NOT NULL, col TINYINT UNSIGNED NOT NULL DEFAULT 0, pos INT NOT NULL DEFAULT 0, note VARCHAR(1000) NOT NULL DEFAULT '',
  KEY place (col, pos), CONSTRAINT bo_tasks_staff FOREIGN KEY (staff_id) REFERENCES bo_staff (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_invoices (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  number INT UNSIGNED NOT NULL UNIQUE,             -- given by the server while the counter is locked: no gaps, no doubles
  customer VARCHAR(150) NOT NULL, customer_km VARCHAR(150) NOT NULL, branch TINYINT UNSIGNED NULL,
  at DATE NOT NULL, due DATE NOT NULL, tax DECIMAL(5,2) NOT NULL DEFAULT 0, paid DATE NULL, staff_id INT UNSIGNED NOT NULL,
  KEY open_ones (paid, due), CONSTRAINT bo_invoices_staff FOREIGN KEY (staff_id) REFERENCES bo_staff (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_invoice_lines (
  invoice_id INT UNSIGNED NOT NULL, pos TINYINT UNSIGNED NOT NULL,
  text VARCHAR(200) NOT NULL, text_km VARCHAR(200) NOT NULL, qty DECIMAL(12,3) NOT NULL, price_cents BIGINT NOT NULL,
  PRIMARY KEY (invoice_id, pos), CONSTRAINT bo_lines_invoice FOREIGN KEY (invoice_id) REFERENCES bo_invoices (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_requests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, staff_id INT UNSIGNED NOT NULL, kind VARCHAR(20) NOT NULL,
  from_day DATE NULL, to_day DATE NULL, value DECIMAL(14,2) NULL, why VARCHAR(500) NOT NULL, at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  state TINYINT UNSIGNED NOT NULL DEFAULT 0, answered_by INT UNSIGNED NULL, answered_at DATETIME NULL, answer VARCHAR(500) NULL,
  KEY waiting (state, at), CONSTRAINT bo_requests_staff FOREIGN KEY (staff_id) REFERENCES bo_staff (id), CONSTRAINT bo_requests_by FOREIGN KEY (answered_by) REFERENCES bo_staff (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_shifts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, staff_id INT UNSIGNED NOT NULL, day DATE NOT NULL, from_hour TINYINT UNSIGNED NOT NULL, to_hour TINYINT UNSIGNED NOT NULL,
  KEY by_day (day, staff_id), CONSTRAINT bo_shifts_staff FOREIGN KEY (staff_id) REFERENCES bo_staff (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_income (             -- one line per day, branch and category. Every chart and report adds up from it. Fill it from your own sales.
  day DATE NOT NULL, branch TINYINT UNSIGNED NOT NULL DEFAULT 0, category TINYINT UNSIGNED NOT NULL, cents BIGINT NOT NULL DEFAULT 0, count INT NOT NULL DEFAULT 0,
  PRIMARY KEY (day, branch, category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_settings (name VARCHAR(40) PRIMARY KEY, value TEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_log (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, staff_id INT UNSIGNED NOT NULL, kind VARCHAR(20) NOT NULL, what VARCHAR(200) NOT NULL DEFAULT '', what_km VARCHAR(200) NOT NULL DEFAULT '',
  KEY by_staff (staff_id, id), CONSTRAINT bo_log_staff FOREIGN KEY (staff_id) REFERENCES bo_staff (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bo_batches (            -- a package that was sent twice after a lost connection is answered, not saved again
  id VARCHAR(60) PRIMARY KEY, staff_id INT UNSIGNED NOT NULL, answer MEDIUMTEXT NOT NULL, at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY by_time (at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
