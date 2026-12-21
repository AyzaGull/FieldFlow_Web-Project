# FieldFlow — Field Force Scheduling and Tracking

| Student | Roll number | Contribution |
| --- | --- | ---: |
| Ayza Gull | BITF24M531 | 25% |
| Bisma | BITF24M535 | 25% |
| Amna Naseem | BITF24M536 | 25% |
| Dania Maryam | BITF24M537 | 25% |
| **Total** | | **100%** |

## Specification document (DI-322 Web Technologies, Project 3)

**Submission details** are recorded on the [team contribution statement](Contribution_Statement.pdf).

> This document describes the system that was designed first and built second. Where the build differs from this text, the difference is listed in section 14.

## 1. What the system does
FieldFlow is a web application for a company that sends staff (engineers, inspectors, surveyors…) to customer sites. **Planners** in the office create jobs and give each job to one staff member for one date and time window. **Field staff** use their phones to see today's jobs, travel to the site, start the job, and record what they did — notes, photos and the customer's signature. While on duty they share their position so the office can see on a live map where everyone is and which job they are on. A dashboard shows whether the day is going to plan.

## 2. Who uses it
| User | Device | Can do |
|---|---|---|
| **Administrator** | desktop | everything a planner can, plus manage staff accounts |
| **Planner** | desktop | manage customers and sites, create/assign/schedule jobs, day and week schedule, live map, dashboard |
| **Field staff** | phone | see own jobs, open details, start/complete/fail, write the report, go on/off duty |

## 3. Scope (what is built)
* Login with roles and a landing page per role; staff accounts (create, edit, deactivate, reset password, profile).
* Customers and their sites (address + map coordinates), with search and filters.
* Jobs: title, description, site, date, time window, priority; create, edit, delete (before work starts), assign, re-assign, unassign.
* Job status flow Created → Assigned → Started → Completed, or Failed (reason required), enforced by the server, with a status history retained for the life of the job.
* Office views: dashboard, day schedule, week schedule, job list, live map.
* Field views: today's jobs in working order, job details, start / complete / fail, report with notes + photos + on-screen signature, duty on/off, location pings, offline handling for reports.
* One Angular app, one ASP.NET Core API (Dapper), one MySQL database; Swagger documentation served live.

## 4. Out of scope (deliberately)
Skills matching, route optimisation, billing/invoicing, customer portal, notifications (email/SMS/push), recurring jobs, double-booking detection, geofencing/automatic arrival detection, background (screen-off) GPS tracking, native mobile apps, multi-company support, password reset by email, refresh tokens/SSO, reports/exports, translations, audit of profile edits, editing a report after submission.

## 5. Assumptions
1. One company, one time zone (`Asia/Karachi`, configurable). Job dates and windows are business-local; all other timestamps are UTC.
2. An assigned job belongs to exactly one staff member on one date (teacher's rule). Failed and Completed jobs are final; a repeat visit is a new job.
3. Staff use a modern phone browser (Chrome/Safari) with GPS and camera; geolocation needs HTTPS (or localhost).
4. A planner may do everything a planner needs but cannot manage user accounts; only an administrator can.
5. "Overdue" means not finished and (dated before today, or dated today with the window already ended).
6. "On duty" is a choice the employee makes; tracking happens only then.
7. Customer/site coordinates are entered by clicking the map or typing them (no address-to-coordinate service).
8. Unfinished jobs from earlier days stay visible to the assigned staff member ("carried over") until finished or failed.
9. Demo data and passwords in `seed.sql` are for demonstration only.

## 6. Data model
Nine tables (the teacher's seven entities + `report_files` and `duty_sessions`). Full definition: `database/schema.sql`, explanation: `docs/DATABASE_SCHEMA.md`.

![ER diagram](diagrams/er-diagram.png)

Key design decisions: files on disk + metadata in MySQL; status/role as checked strings; `row_version` for concurrency; append-only history; foreign keys with RESTRICT so nothing is orphaned (customer→sites→jobs→report); `duty_sessions` + `location_pings.duty_session_id NOT NULL` makes "no tracking off duty" structural; a unique generated column allows only one open duty session per person.

## 7. Job state diagram
![Job state diagram](diagrams/job-state.png)

Allowed moves and who may make them are listed in `docs/JOB_STATUS_FLOW.md`. The API rejects everything else with 409 (e.g. start a completed job, start an unassigned job) or 403 (someone else's job); every successful change writes one history row in the same transaction.

## 8. Privacy answer — tracking people is personal data
| Question | Our answer |
|---|---|
| **What do we collect?** | Only while on duty: latitude, longitude, GPS accuracy and the server time, every 30 s. No device identifiers, no speed/route analytics, no background tracking (the browser sends nothing when the app is closed). |
| **Who can see it?** | Administrators and Planners, through the live map, which shows only the **latest** position of people currently on duty. Field staff cannot see anyone's location. No endpoint returns location history. |
| **How long do we keep it?** | 30 days, then a daily background job deletes older pings (`Tracking:RetentionDays`). |
| **What stops tracking at the weekend / off duty?** | (1) The phone only sends pings after the employee presses *Start duty* and stops on *End duty* or logout. (2) The **server refuses** pings without an open duty session (409 `NOT_ON_DUTY`), so even a modified client cannot record off duty. (3) The database cannot store a ping without a duty session. (4) A duty session auto-closes after 16 hours if someone forgets. (5) Positions older than 30 minutes disappear from the map. |
| **Consent / transparency** | The first time someone goes on duty they see a plain-language notice (what, who, how long) and must confirm; the duty state is always visible in the app header. |
| **Other protections** | HTTPS in real use, JWT identifies the person (never an id sent by the client), server clock for timestamps, deactivated users are cut off immediately. |

## 9. Two planners, one job
Every job has a `row_version`. A planner's assign/edit request carries the version they saw. The server locks the row (`SELECT … FOR UPDATE`), compares versions, and only then changes the job and increments the version. If planner B tries to assign a job that planner A has just changed, B receives **409 CONCURRENCY_CONFLICT** — nothing is written — and the screen explains that the job was changed by someone else and reloads it. Result: exactly one assignment wins, deliberately and visibly; no silent overwrite.

## 10. Offline behaviour (field app)
Losing signal is normal. When a report is submitted the whole report (notes, photos, signature, a unique submission id) is first stored on the phone (IndexedDB). If the send fails the user sees "Saved on this phone — not sent yet", the job is shown as **Waiting to send** (never "Completed"), and the app retries automatically when the connection returns, at start-up, every minute, or on *Send now*. The unique submission id makes retries idempotent — the server stores the report once. Start/Fail show a clear error and can be retried (not queued); location pings that fail are dropped. See `docs/diagrams/offline-sequence.png`.

![Offline sequence](diagrams/offline-sequence.png)

## 11. Screens and wireframes
Nineteen screens listed with their purpose in `docs/WIREFRAMES.md`, which also contains the wireframes of the main office and field screens.

## 12. What we would build next with another month
1. Queue Start/Fail actions offline too and use a service worker (installable PWA, background sync).
2. Refresh tokens + HttpOnly cookie sessions; login throttling; password reset by email.
3. Double-booking warnings and a drag-and-drop schedule board; recurring jobs.
4. Push notifications ("new job assigned"), and real-time map/dashboard via SignalR instead of polling.
5. Geocoding (address → coordinates) and arrival detection with geofences.
6. Photo thumbnails, report PDF export for the customer, audit log screen.
7. Expand existing tests with service and Angular component coverage and run the suite in CI.
8. Container-based deployment and an S3-compatible file store.

## 13. Architecture summary
![Architecture](diagrams/architecture.png)

Angular 22 (standalone components, Material 3, Leaflet) → ASP.NET Core 10 Web API (Controllers → Services → Repositories with Dapper) → MySQL 8 + file folder. Details and reasons: `docs/ARCHITECTURE.md`. API: 50 endpoints, documented live at `/swagger`; contract in `docs/API_CONTRACTS.md`.

## 14. Differences between design and build
See [DECISIONS.md](DECISIONS.md) for driver version, shared repositories, storage, privacy and operational limits.

## 15. Risks and limitations
Browsers cannot track location in the background, so staff must keep the app open while on duty (shown in the UI). The JWT is stored in `localStorage`. Automated scenarios and remaining manual checks are listed in TEST_REPORT.md. OpenStreetMap public tiles are for light use only.
