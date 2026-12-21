# FieldFlow — Database Schema (v1.0, FROZEN)

Engine: **MySQL 8.0.16+** (InnoDB, utf8mb4). Files: `database/schema.sql` (creates DB `fieldflow` + 9 tables), `database/seed.sql` (demo data).
ER diagram: `docs/diagrams/er-diagram.png` (source `er-diagram.mmd`). **Table and column names are frozen — never rename, add or drop one in a module.**

## 1. Creating the database (clean machine)
```bash
mysql -u root -p < database/schema.sql          # creates database fieldflow + tables (drops existing tables first!)
mysql -u root -p fieldflow < database/seed.sql  # demo users, customers, sites, jobs
mysql -u root -p < database/create_app_user.sql # creates user fieldflow_app / fieldflow_pass (matches appsettings.json)
```
Windows: use *MySQL Command Line Client* or MySQL Workbench → *File > Run SQL Script*. To start again, run the three scripts again.

## 2. Tables

| Table | Owner module | Purpose |
|---|---|---|
| `users` | 1 | staff accounts: login (email + BCrypt hash), role, active flag |
| `customers` | 2 | companies we work for |
| `sites` | 2 | places of work belonging to one customer, with coordinates |
| `jobs` | 3 (CRUD/assign) · 4 (status changes via `JobTransitions`) | the work items |
| `job_status_history` | written ONLY through `JobTransitions` | append-only trail of every status change |
| `job_reports` | 4 | one report per job: notes + who/when |
| `report_files` | 4 | photo and signature files of a report (metadata; bytes on disk) |
| `duty_sessions` | 4 | "on duty" periods; the gate for location tracking |
| `location_pings` | 4 writes · 3 reads | GPS points recorded only inside a duty session |

Mapping to the teacher's entities: User=`users`, Customer=`customers`, Site=`sites`, Job=`jobs`, JobStatusHistory=`job_status_history`,
JobReport=`job_reports`+`report_files`, LocationPing=`location_pings`. `duty_sessions` is the one extra table (needed for "recorded only while on duty").

## 3. Columns (summary — `schema.sql` is the exact definition)

**users**: `id` PK · `full_name` · `email` UNIQUE · `password_hash` · `role` CHECK(Administrator|Planner|FieldStaff) · `phone` NULL · `is_active` · `last_login_at` NULL · `created_at` · `updated_at`.
**customers**: `id` PK · `name` UNIQUE · `contact_name` NULL · `email` NULL · `phone` NULL · `notes` NULL · timestamps.
**sites**: `id` PK · `customer_id` FK→customers · `name` · `address_line` · `city` · `postal_code` NULL · `latitude` DECIMAL(9,6) · `longitude` DECIMAL(9,6) · `contact_name`/`contact_phone`/`access_notes` NULL · timestamps · UNIQUE(`customer_id`,`name`).
**jobs**: `id` PK · `title` · `description` NULL · `site_id` FK · `job_date` DATE · `window_start`/`window_end` TIME · `priority` · `status` · `assigned_user_id` FK NULL · `failure_reason` NULL · `started_at`/`finished_at` NULL · `row_version` · `created_by_user_id` FK · timestamps.
**job_status_history**: `id` BIGINT PK · `job_id` FK · `old_status` NULL · `new_status` · `changed_by_user_id` FK · `assigned_user_id` FK NULL · `note` NULL · `changed_at`.
**job_reports**: `id` PK · `job_id` FK UNIQUE · `notes` · `submitted_by_user_id` FK · `client_submission_id` UNIQUE · `submitted_at`.
**report_files**: `id` PK · `report_id` FK · `kind` (Photo|Signature) · `stored_path` · `original_name` NULL · `content_type` · `size_bytes` · `created_at`.
**duty_sessions**: `id` PK · `user_id` FK · `started_at` · `ended_at` NULL · `end_reason` NULL (Manual|Logout|AutoTimeout) · `open_user_id` (generated, UNIQUE).
**location_pings**: `id` BIGINT PK · `duty_session_id` FK · `user_id` FK · `latitude` · `longitude` · `accuracy_m` NULL · `recorded_at`.

## 4. Relationships and delete rules (no orphans)

```
customers 1──* sites 1──* jobs *──1 users (assigned_user_id, created_by_user_id)
jobs 1──* job_status_history          jobs 1──0..1 job_reports 1──* report_files
users 1──* duty_sessions 1──* location_pings
```
| Relationship | On delete | Meaning |
|---|---|---|
| sites → customers | RESTRICT | a customer with sites cannot be deleted (API: 409 `HAS_DEPENDENTS`) |
| jobs → sites | RESTRICT | a site used by jobs cannot be deleted |
| jobs → users (assignee, creator) | RESTRICT | people are deactivated, not deleted |
| job_status_history → jobs | **CASCADE** | only a never-started job can be deleted; its trail goes with it |
| job_reports → jobs | RESTRICT | a job with a report can never be deleted |
| report_files → job_reports | CASCADE | files belong to the report |
| duty_sessions → users | RESTRICT | |
| location_pings → duty_sessions | **CASCADE** | retention clean-up can drop whole sessions; a ping cannot exist without a duty session (this is how "only while on duty" is built into the schema) |

## 5. Rules enforced by the database itself (second line of defence)
* `ck_jobs_window`: `window_end > window_start`.
* `ck_jobs_assignee`: status `Created` ⇔ no assignee. Any other status has an assignee.
* `ck_jobs_failure`: status `Failed` ⇒ `failure_reason` is not null.
* status / priority / role / file kind / end reason value lists; latitude/longitude ranges.
* `uq_duty_one_open_per_user`: a generated column `open_user_id = IF(ended_at IS NULL, user_id, NULL)` with a UNIQUE index → at most one open duty session per person (MySQL allows many NULLs).
* `uq_reports_job` (one report per job) and `uq_reports_submission` (a retry cannot create a second report).
* Violations are translated by `ErrorHandlingMiddleware` (1062→409 `DUPLICATE`, 1451→409 `HAS_DEPENDENTS`, 1452→400, 3819→409).

## 6. Indexes and why
| Index | Serves |
|---|---|
| `users(email)` UNIQUE | login |
| `users(role, is_active)` | field-staff drop-down, staff lists |
| `sites(customer_id, name)` UNIQUE, `sites(city)` | per-customer uniqueness, city filter |
| `jobs(job_date, status)` | day/week schedule, dashboard counts, overdue |
| `jobs(assigned_user_id, job_date)` | "my jobs today" in the field app, per-person schedule |
| `jobs(site_id)`, `jobs(status)` | FK, in-progress count |
| `job_status_history(job_id, changed_at)` | history of one job |
| `report_files(report_id, kind)` | load a report |
| `location_pings(user_id, recorded_at)` | latest ping per person (map) |
| `location_pings(recorded_at)` | retention delete |
| `duty_sessions(user_id, started_at)` | find/close sessions |

## 7. Design decisions (viva-ready)
* **Files on disk, metadata in MySQL.** Photos are 0.3–8 MB each; BLOBs would bloat backups and every `SELECT *`. The path is relative, so the storage folder can move.
* **Status as VARCHAR + CHECK** not ENUM: readable, portable, and Dapper never has to convert numbers to enums.
* **`row_version`** gives cheap optimistic locking without a separate lock table (see ARCHITECTURE §J).
* **History is append-only**: the application has no UPDATE/DELETE for it (the only delete is the cascade of a never-started job).
* **`user_id` duplicated in `location_pings`** (it could be found through the session). Deliberate: the "latest ping per person" and retention queries stay join-free. The session is the authority; the API always writes the same user into both.
* **Instants UTC, job date/window local**: a job "09:00–11:00 on 21 Dec" means the same wall-clock time to everyone; timestamps like `started_at` are unambiguous.
* **`DEFAULT (UTC_TIMESTAMP(3))`** not `CURRENT_TIMESTAMP`: avoids depending on the MySQL server's time zone. Never use `NOW()` in queries.
* **Coordinates DECIMAL(9,6)**: ~0.1 m precision, exact (no float rounding).
* **No `ON UPDATE CURRENT_TIMESTAMP`**: it would use server-local time; repositories set `updated_at = UTC_TIMESTAMP(3)` explicitly in every UPDATE.
* **Not stored**: passwords in plaintext, tokens, file bytes, raw device info.

## 8. Seed data (`seed.sql`) — fixed ids the other docs rely on
Users 1–6 (see header of the file; password `Admin@123` / `Planner@123` / `Staff@123`), customers 1–3, sites 1–5, jobs 1–14 covering every status
(1 Completed with report, 2 and 4 Started, 3/5/8/9/10/12 Assigned, 6 Failed, 7/11/13/14 Created; job 9 is overdue), two staff on duty with pings (users 3 and 4), history rows consistent with each job.
Dates are relative to `CURDATE()` so the demo always has "today" data. The two demo files for job 1's report are in `backend/FieldFlow.API/storage/seed/`.
