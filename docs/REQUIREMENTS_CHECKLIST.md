See [TEST_REPORT.md](TEST_REPORT.md) for executed checks and remaining work. This is the original rubric for the team review.

# FieldFlow — Teacher's Requirements Checklist (traceability)

Source: *DI-322 Semester Projects and Specs — Project 3.* Every line of the teacher's specification is listed, with the module that delivers it and how to verify it.
The status column records verified stack checks. Sections B–H map requirements to implementation. See TEST_REPORT.md for coverage and checks still requiring real devices.

## A. Mandatory stack
| Requirement | Delivered by | Verify | Status |
|---|---|---|---|
| Angular frontend | kernel + all modules | `ng build` | PASS · development and production |
| .NET Core (C#) backend | kernel + all modules | `dotnet build` | PASS · 0 errors and 0 warnings |
| Dapper for all data access | all backend modules | grep: no EF/ADO command code; repositories use Dapper | PASS · Dapper repositories and no EF package |
| MySQL | `database/` | scripts run on MySQL 8 | PASS · 8.0.46 with all three scripts |
| Swagger served by the app | shared (`/swagger`) | open `/swagger`, all 50 endpoints, Authorize | PASS · Swagger UI and 50 matching operations |

## B. Data model (minimum entities)
| Entity | Table | Module |
|---|---|---|
| User (name, credentials, role, active) | `users` | 1 |
| Customer (name, contact details) | `customers` | 2 |
| Site (customer, address, coordinates) | `sites` | 2 |
| Job (title, description, site, date, time window, priority, assignee, status) | `jobs` | 3 |
| JobStatusHistory (job, old, new, who, when; never overwritten) | `job_status_history` | shared kernel (`JobTransitions`) |
| JobReport (job, notes, ≥1 photo, signature image) | `job_reports` + `report_files` | 4 |
| LocationPing (staff, coordinates, timestamp, accuracy; only on duty) | `location_pings` + `duty_sessions` | 4 |

## C. Job status flow
| Requirement | Delivered | Verify (JOB_STATUS_FLOW §4) |
|---|---|---|
| Created → Assigned → Started → Completed, or Failed with reason | `JobStatusRules`, `JobTransitions` | table of transitions |
| State diagram drawn | `docs/diagrams/job-state.png` | file exists, matches the table |
| Enforced in the API (completed job cannot be started) | `JobTransitions` (Modules 3, 4) | call start on job 1 → 409 |

## D. Required screens
**Office (web)**
| Screen | Module | Route |
|---|---|---|
| Login with correct landing page by role | 1 | `/login` → `/office/dashboard` or `/field/jobs` |
| Manage staff | 1 | `/office/staff` |
| Manage customers | 2 | `/office/customers` |
| Manage sites | 2 | `/office/sites` |
| Create a job, assign to staff for a date and time window | 3 | `/office/jobs/new`, job detail |
| Day view and week view; unassigned jobs clearly visible | 3 | `/office/schedule/day`, `/office/schedule/week` |
| Live map: where staff are + which job each is on | 3 | `/office/map` |
| Dashboard: completed today, in progress, overdue, not yet assigned | 3 | `/office/dashboard` |

**Field (phone, responsive web)**
| Screen | Module | Route |
|---|---|---|
| Login; today's jobs in the order they should be done | 1, 4 | `/field/jobs` |
| Open a job: site, contact, what to do | 4 | `/field/jobs/:id` |
| Start / complete / fail with reason | 4 | job detail actions |
| Report: notes, ≥1 photo, customer signature on screen | 4 | `/field/jobs/:id/report` |
| Send location while on duty; stop when off duty | 4 | duty toggle in field shell |

## E. Interface and experience requirements
| Requirement | How it is met | Verify |
|---|---|---|
| Field side usable one-handed on a phone | bottom nav, 48–56 px targets, single column (DESIGN_GUIDE §7) | open on a real phone / 390 px emulation |
| Loading / empty / failed on every data screen | `<ff-state>` | stop the API, disable data, reload each screen |
| Destructive actions confirm; saves confirm | `ConfirmService`, `NotificationService` | click delete / save everywhere |
| Client validation + server errors on the right field | reactive forms + `applyServerErrors` | submit a duplicate customer name |
| Consistent visual language | tokens, shared chips/buttons (DESIGN_GUIDE) | grep for hard-coded colours; eyeball |
| Readable: contrast, text size, tap targets | tokens ≥ 4.5:1, 16–17 px, 48 px | NOT RUN · full accessibility audit |

## F. Required API surface
| Requirement | Endpoints |
|---|---|
| Authentication returning a token; roles enforced on the server for every request | `POST /api/auth/login`; fallback policy + `[Authorize(Roles)]` |
| CRUD users, customers, sites, jobs | §5, §6, §7, §8 |
| Assignment and status changes validated against the flow | `assign`, `unassign`, `start`, `complete`, `fail` |
| Job queries: by staff + date (field); by date range + status (planner) | `GET /api/field/jobs?date=`; `GET /api/jobs?dateFrom&dateTo&status` |
| Report submission with photo upload and signature | `POST /api/field/jobs/{id}/complete` |
| Location updates in; current positions out | `POST /api/field/location-pings`; `GET /api/map/staff-positions` |
| Dashboard figures computed on the server | `GET /api/dashboard/summary` (SQL) |
| All via Dapper over MySQL, documented in Swagger | all |

## G. Specification-document contents
| Required | Where |
|---|---|
| Scope and out-of-scope | PROJECT_SPECIFICATION §3–4 |
| Data model + job state diagram | §6, §7 |
| Screen list (one-line purpose) + wireframes of main screens | §11, `docs/WIREFRAMES.md` |
| Privacy answer | §8 |
| What to build next with another month | §12 |

## H. The three "problems left for you"
| Problem | Decision | Where |
|---|---|---|
| Privacy: what is collected, who sees it, how long kept, what stops tracking at the weekend | on-duty sessions, server rejects pings off duty, office-only, 30-day retention, notice | ARCHITECTURE §H, SPEC §8 |
| Offline: what happens when a submission fails; storing and sending later earns credit | IndexedDB outbox, idempotent retry, "waiting to send" badge | ARCHITECTURE §K, SPEC §10 |
| Two planners, one job | row-version optimistic lock + `FOR UPDATE` → 409, UI reload message | ARCHITECTURE §J, SPEC §9 |

## I. Submission items (teacher's list of seven) — see ARCHITECTURE §7 and INTEGRATION_GUIDE.md.

## J. Marking rubric self-check (100 marks)
| Area | Marks | What earns them here |
|---|---|---|
| Architecture & design | 25 | layered backend, frozen contracts, reasons documented (this blueprint); keep it clean rather than big |
| Working implementation | 25 | main paths end to end; errors handled (envelope, states) — **run the demo script twice** |
| Documentation & diagrams | 20 | spec, architecture picture, Swagger, README a stranger can follow |
| Thinking beyond the brief | 15 | carried-over jobs, idempotent report retry, one-started-job rule, stale positions, auto duty timeout, retention, magic-byte upload checks, deactivation cuts off tokens — each documented |
| Demo & viva | 15 | each of you explains your own module (VIVA_GUIDE.md) |
