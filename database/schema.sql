-- =====================================================================
-- FieldFlow — MySQL 8.0+ schema                       (version 1.0, FROZEN)
-- Run on a clean server:   mysql -u root -p < database/schema.sql
--
-- CONVENTIONS (every module must follow these):
--   * Table + column names are snake_case. C# properties are PascalCase;
--     Dapper maps them (DefaultTypeMap.MatchNamesWithUnderscores = true).
--   * All instants (created_at, started_at, recorded_at ...) are stored in
--     UTC as DATETIME(3). NEVER use NOW()/CURRENT_TIMESTAMP in queries:
--     use UTC_TIMESTAMP(3) (NOW() follows the server's local time zone).
--   * job_date is a business-local DATE and window_start/window_end are
--     business-local TIME values (company time zone, see appsettings).
--   * Status/role/priority columns are VARCHAR + CHECK (readable in SQL,
--     no enum ordinals; Dapper never has to convert enums).
--   * No hard deletes of people: users are deactivated (is_active = 0).
--   * No ON DELETE CASCADE except where noted (history rows of a deleted
--     job, pings of a deleted duty session, files of a deleted report).
-- =====================================================================

CREATE DATABASE IF NOT EXISTS fieldflow
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE fieldflow;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS location_pings;
DROP TABLE IF EXISTS duty_sessions;
DROP TABLE IF EXISTS report_files;
DROP TABLE IF EXISTS job_reports;
DROP TABLE IF EXISTS job_status_history;
DROP TABLE IF EXISTS jobs;
DROP TABLE IF EXISTS sites;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 1. users                                                (Module 1)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id             INT           NOT NULL AUTO_INCREMENT,
  full_name      VARCHAR(100)  NOT NULL,
  email          VARCHAR(190)  NOT NULL,                 -- the login name
  password_hash  VARCHAR(100)  NOT NULL,                 -- BCrypt, never plaintext
  role           VARCHAR(20)   NOT NULL,                 -- Administrator | Planner | FieldStaff
  phone          VARCHAR(30)   NULL,
  is_active      TINYINT(1)    NOT NULL DEFAULT 1,
  last_login_at  DATETIME(3)   NULL,
  created_at     DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  updated_at     DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY ix_users_role_active (role, is_active),
  CONSTRAINT ck_users_role CHECK (role IN ('Administrator', 'Planner', 'FieldStaff'))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. customers                                            (Module 2)
-- ---------------------------------------------------------------------
CREATE TABLE customers (
  id             INT           NOT NULL AUTO_INCREMENT,
  name           VARCHAR(150)  NOT NULL,
  contact_name   VARCHAR(100)  NULL,
  email          VARCHAR(190)  NULL,
  phone          VARCHAR(30)   NULL,
  notes          VARCHAR(500)  NULL,
  created_at     DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  updated_at     DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_name (name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. sites                                                (Module 2)
-- A customer has many sites. A customer with sites cannot be deleted.
-- ---------------------------------------------------------------------
CREATE TABLE sites (
  id             INT           NOT NULL AUTO_INCREMENT,
  customer_id    INT           NOT NULL,
  name           VARCHAR(150)  NOT NULL,                 -- e.g. "Main Factory"
  address_line   VARCHAR(255)  NOT NULL,
  city           VARCHAR(100)  NOT NULL,
  postal_code    VARCHAR(20)   NULL,
  latitude       DECIMAL(9,6)  NOT NULL,                 -- WGS84, for the map
  longitude      DECIMAL(9,6)  NOT NULL,
  contact_name   VARCHAR(100)  NULL,                     -- person on site (falls back to customer contact in the UI)
  contact_phone  VARCHAR(30)   NULL,
  access_notes   VARCHAR(500)  NULL,                     -- gate codes, parking, safety notes
  created_at     DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  updated_at     DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (id),
  UNIQUE KEY uq_sites_customer_name (customer_id, name),
  KEY ix_sites_city (city),
  CONSTRAINT fk_sites_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_sites_lat CHECK (latitude  BETWEEN -90  AND 90),
  CONSTRAINT ck_sites_lng CHECK (longitude BETWEEN -180 AND 180)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. jobs                                                 (Module 3 owns CRUD;
--                                                          Module 4 changes status)
-- row_version is the optimistic-concurrency counter (see ARCHITECTURE.md §J):
-- it is incremented by EVERY update of the row.
-- ---------------------------------------------------------------------
CREATE TABLE jobs (
  id                  INT           NOT NULL AUTO_INCREMENT,
  title               VARCHAR(150)  NOT NULL,
  description         VARCHAR(2000) NULL,
  site_id             INT           NOT NULL,
  job_date            DATE          NOT NULL,            -- business-local date
  window_start        TIME          NOT NULL,            -- business-local time
  window_end          TIME          NOT NULL,
  priority            VARCHAR(10)   NOT NULL DEFAULT 'Normal',   -- Low | Normal | High | Urgent
  status              VARCHAR(10)   NOT NULL DEFAULT 'Created',  -- Created | Assigned | Started | Completed | Failed
  assigned_user_id    INT           NULL,
  failure_reason      VARCHAR(500)  NULL,                -- required when status = Failed
  started_at          DATETIME(3)   NULL,                -- UTC
  finished_at         DATETIME(3)   NULL,                -- UTC, set on Completed or Failed
  row_version         INT           NOT NULL DEFAULT 1,
  created_by_user_id  INT           NOT NULL,
  created_at          DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  updated_at          DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (id),
  KEY ix_jobs_date_status (job_date, status),
  KEY ix_jobs_assignee_date (assigned_user_id, job_date),
  KEY ix_jobs_site (site_id),
  KEY ix_jobs_status (status),
  CONSTRAINT fk_jobs_site     FOREIGN KEY (site_id)            REFERENCES sites (id) ON DELETE RESTRICT,
  CONSTRAINT fk_jobs_assignee FOREIGN KEY (assigned_user_id)   REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_jobs_creator  FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT ck_jobs_window   CHECK (window_end > window_start),
  CONSTRAINT ck_jobs_priority CHECK (priority IN ('Low', 'Normal', 'High', 'Urgent')),
  CONSTRAINT ck_jobs_status   CHECK (status IN ('Created', 'Assigned', 'Started', 'Completed', 'Failed')),
  -- A Created job has no assignee; every other status has one.
  CONSTRAINT ck_jobs_assignee CHECK (
       (status = 'Created' AND assigned_user_id IS NULL)
    OR (status <> 'Created' AND assigned_user_id IS NOT NULL)),
  -- A Failed job always carries a reason.
  CONSTRAINT ck_jobs_failure  CHECK (status <> 'Failed' OR failure_reason IS NOT NULL)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. job_status_history   (append-only audit trail — never UPDATEd)
-- old_status is NULL for the creation row. A re-assignment is recorded as
-- Assigned -> Assigned with a note. Deleting a (never-started) job removes
-- its history, which is the only cascade here.
-- ---------------------------------------------------------------------
CREATE TABLE job_status_history (
  id                  BIGINT        NOT NULL AUTO_INCREMENT,
  job_id              INT           NOT NULL,
  old_status          VARCHAR(10)   NULL,
  new_status          VARCHAR(10)   NOT NULL,
  changed_by_user_id  INT           NOT NULL,
  assigned_user_id    INT           NULL,                -- assignee AFTER this change
  note                VARCHAR(500)  NULL,                -- failure reason, "Reassigned from X to Y", ...
  changed_at          DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (id),
  KEY ix_history_job_time (job_id, changed_at),
  CONSTRAINT fk_history_job      FOREIGN KEY (job_id)             REFERENCES jobs (id)  ON DELETE CASCADE,
  CONSTRAINT fk_history_user     FOREIGN KEY (changed_by_user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_history_assignee FOREIGN KEY (assigned_user_id)   REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT ck_history_new      CHECK (new_status IN ('Created', 'Assigned', 'Started', 'Completed', 'Failed')),
  CONSTRAINT ck_history_old      CHECK (old_status IS NULL OR old_status IN ('Created', 'Assigned', 'Started', 'Completed', 'Failed'))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. job_reports + report_files                           (Module 4)
-- One report per job (UNIQUE job_id). Files live on disk; only metadata
-- is stored here. client_submission_id makes retries idempotent.
-- ---------------------------------------------------------------------
CREATE TABLE job_reports (
  id                    INT           NOT NULL AUTO_INCREMENT,
  job_id                INT           NOT NULL,
  notes                 VARCHAR(2000) NOT NULL,
  submitted_by_user_id  INT           NOT NULL,
  client_submission_id  CHAR(36)      NOT NULL,          -- GUID generated by the phone
  submitted_at          DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (id),
  UNIQUE KEY uq_reports_job (job_id),
  UNIQUE KEY uq_reports_submission (client_submission_id),
  CONSTRAINT fk_reports_job  FOREIGN KEY (job_id)               REFERENCES jobs (id)  ON DELETE RESTRICT,
  CONSTRAINT fk_reports_user FOREIGN KEY (submitted_by_user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE report_files (
  id            INT           NOT NULL AUTO_INCREMENT,
  report_id     INT           NOT NULL,
  kind          VARCHAR(10)   NOT NULL,                  -- Photo | Signature
  stored_path   VARCHAR(300)  NOT NULL,                  -- relative to Storage:RootPath, e.g. jobs/12/photos/<guid>.jpg
  original_name VARCHAR(255)  NULL,                      -- display only; NEVER used to build a path
  content_type  VARCHAR(50)   NOT NULL,
  size_bytes    INT           NOT NULL,
  created_at    DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (id),
  KEY ix_report_files_report (report_id, kind),
  CONSTRAINT fk_report_files_report FOREIGN KEY (report_id) REFERENCES job_reports (id) ON DELETE CASCADE,
  CONSTRAINT ck_report_files_kind   CHECK (kind IN ('Photo', 'Signature'))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. duty_sessions                                        (Module 4)
-- "On duty" is an explicit session. Pings are only accepted while the user
-- has an OPEN session (ended_at IS NULL). The generated column + unique key
-- guarantees at most ONE open session per user, enforced by the database.
-- ---------------------------------------------------------------------
CREATE TABLE duty_sessions (
  id            INT           NOT NULL AUTO_INCREMENT,
  user_id       INT           NOT NULL,
  started_at    DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  ended_at      DATETIME(3)   NULL,
  end_reason    VARCHAR(12)   NULL,                      -- Manual | Logout | AutoTimeout
  open_user_id  INT GENERATED ALWAYS AS (IF(ended_at IS NULL, user_id, NULL)) STORED,
  PRIMARY KEY (id),
  UNIQUE KEY uq_duty_one_open_per_user (open_user_id),
  KEY ix_duty_user_started (user_id, started_at),
  CONSTRAINT fk_duty_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT ck_duty_reason CHECK (end_reason IS NULL OR end_reason IN ('Manual', 'Logout', 'AutoTimeout'))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. location_pings                                       (Module 4 writes,
--                                                          Module 3 reads)
-- user_id is deliberately duplicated from duty_sessions so that
-- "latest ping per person" and per-user retention queries need no join.
-- recorded_at is ALWAYS the server's clock (cannot be spoofed by the phone).
-- ---------------------------------------------------------------------
CREATE TABLE location_pings (
  id               BIGINT        NOT NULL AUTO_INCREMENT,
  duty_session_id  INT           NOT NULL,
  user_id          INT           NOT NULL,
  latitude         DECIMAL(9,6)  NOT NULL,
  longitude        DECIMAL(9,6)  NOT NULL,
  accuracy_m       DECIMAL(8,2)  NULL,
  recorded_at      DATETIME(3)   NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  PRIMARY KEY (id),
  KEY ix_pings_user_time (user_id, recorded_at),
  KEY ix_pings_session_time (duty_session_id, recorded_at),
  KEY ix_pings_recorded (recorded_at),                   -- retention clean-up
  CONSTRAINT fk_pings_session FOREIGN KEY (duty_session_id) REFERENCES duty_sessions (id) ON DELETE CASCADE,
  CONSTRAINT fk_pings_user    FOREIGN KEY (user_id)         REFERENCES users (id)         ON DELETE RESTRICT,
  CONSTRAINT ck_pings_lat CHECK (latitude  BETWEEN -90  AND 90),
  CONSTRAINT ck_pings_lng CHECK (longitude BETWEEN -180 AND 180)
) ENGINE=InnoDB;
