# FieldFlow — API Contracts (v1.0, FROZEN)

This is the **single source of truth** for every HTTP endpoint. Backend DTOs, Swagger and the Angular API clients
(`frontend/fieldflow-angular/src/app/core/api/*.api.ts` + `core/models/*.ts`) all implement exactly this document.
**Do not invent routes, rename fields or change shapes.** If you find a real problem, record it in your module report
under "Contract change requests" and carry on with the contract as written — the integrator decides.

Base URL in development: `http://localhost:5080` (Angular dev server proxies `/api` to it). Swagger UI: `/swagger`.

---

## 1. Conventions

| Topic | Rule |
|---|---|
| Prefix | every route starts with `/api` |
| Format | JSON, UTF-8, **camelCase** property names. Enums are strings (`"Assigned"`). |
| Dates / times | date `"2026-12-21"`; time `"08:30"` (24 h, `HH:mm`); instants `"2026-12-21T09:30:00.000Z"` (UTC, always `Z`). Job `jobDate`/`windowStart`/`windowEnd` are *business-local* (company time zone, `Company:TimeZone`); all other timestamps are UTC. |
| Auth | `Authorization: Bearer <accessToken>` on every endpoint except those marked **Anonymous**. Secure by default: an endpoint without `[AllowAnonymous]` needs a valid token. |
| Roles | `Administrator`, `Planner`, `FieldStaff`. Shown as **Roles:** on each endpoint. "Office" = Administrator + Planner. |
| Success envelope | `{ "success": true, "data": <payload or null>, "message": null }` |
| Created | `POST` that creates a resource returns **201** with the new resource in `data`. All other successful calls return **200**. Deletes return 200 with `"data": null`. |
| Nulls | optional values are sent as `null`, never omitted. In requests, optional fields may be omitted or `null`. |
| IDs | integers (`int`). |
| Money / units | none in this system. Coordinates are decimal degrees (WGS84), `latitude` −90…90, `longitude` −180…180. |
| Strings | trimmed by the server; empty string for an optional field is stored as `null`. |

### Success example
```json
{ "success": true, "data": { "id": 7, "name": "Indus Textiles Ltd" }, "message": null }
```

## 2. Error format (one shape for every failure)

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "fieldErrors": { "windowEnd": ["End time must be after the start time."] },
    "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-00"
  }
}
```
`fieldErrors` is `null` unless the error belongs to specific fields; keys are camelCase request property names.
The same body is produced for **every** failure — including 401/403/404 produced by the framework — by `ErrorHandlingMiddleware`.

| HTTP | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | malformed JSON, missing/invalid field (`fieldErrors` filled), unknown referenced id |
| 401 | `INVALID_CREDENTIALS` | wrong email or password (login only; message is deliberately the same for both) |
| 401 | `UNAUTHORIZED` | no token, bad token, expired token, or the user was deactivated |
| 403 | `ACCOUNT_INACTIVE` | correct password but the account is deactivated (login only) |
| 403 | `FORBIDDEN` | logged in but the role/ownership does not allow it (e.g. field staff opening someone else's job) |
| 404 | `NOT_FOUND` | the resource (or route) does not exist |
| 409 | `DUPLICATE` | unique value already used (`fieldErrors` names the field when known, e.g. `email`, `name`) |
| 409 | `HAS_DEPENDENTS` | delete refused because other records use it (customer with sites, site with jobs, user with history) |
| 409 | `CONCURRENCY_CONFLICT` | `rowVersion` is stale: somebody else changed the job first |
| 409 | `INVALID_STATUS_TRANSITION` | the job state machine does not allow this move |
| 409 | `BUSINESS_RULE_VIOLATION` | any other rule (see each endpoint) |
| 409 | `NOT_ON_DUTY` | location ping while off duty |
| 413 | `PAYLOAD_TOO_LARGE` | upload over the size limit |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | upload is not an allowed image type |
| 500 | `INTERNAL_ERROR` | unexpected server fault. Details are only in the server log; quote `traceId`. |
| 503 | `DATABASE_UNAVAILABLE` | only `GET /api/health` |

Angular: the error interceptor converts every one of these into an `ApiException` (`status`, `code`, `message`, `fieldErrors`, `traceId`);
network failure becomes `code: "NETWORK_ERROR"`, `status: 0`.

## 3. Paging, sorting, filtering

List endpoints marked **paged** accept `page` (default 1) and `pageSize` (default 20, max 100) and return:
```json
{ "items": [ ... ], "page": 1, "pageSize": 20, "totalCount": 53, "totalPages": 3 }
```
`sort` takes one of the listed values (a leading `-` means descending); unknown values → 400. `search` is a case-insensitive "contains" match on the listed columns.
Filters are combined with AND.

---

## 4. Module 1 — Authentication (`AuthController`, route `/api/auth`)

### POST `/api/auth/login` — Anonymous
Request `{ "email": "planner@fieldflow.test", "password": "Planner@123" }` (email required, valid; password required).
Response 200:
```json
{ "success": true, "data": {
  "accessToken": "eyJhbGciOi...", "tokenType": "Bearer", "expiresAt": "2026-12-21T17:00:00.000Z",
  "user": { "id": 2, "fullName": "Pari Planner", "email": "planner@fieldflow.test", "role": "Planner",
            "phone": "+92 300 0000002", "isActive": true, "lastLoginAt": "2026-12-20T09:00:00.000Z", "createdAt": "2026-12-01T08:00:00.000Z" },
  "landingPath": "/office/dashboard" }, "message": null }
```
`landingPath`: `FieldStaff → "/field/jobs"`, others `"/office/dashboard"` (use `Roles.LandingPath`).
Errors: 400 `VALIDATION_ERROR`; 401 `INVALID_CREDENTIALS`; 403 `ACCOUNT_INACTIVE`.
Side effect: `users.last_login_at = UTC_TIMESTAMP(3)`.

### POST `/api/auth/logout` — any logged-in role
No body. Stateless JWT: the server writes an audit log line and returns `{ "success": true, "data": null }`; the client discards the token.
(Ending duty on logout is done by the Angular logout hook of Module 4 (`LogoutHookRegistry`), see ARCHITECTURE §H.)

### GET `/api/auth/me` — any logged-in role → `UserDto` (200). 401 if token invalid.

### PUT `/api/auth/me/profile` — any logged-in role
Request `{ "fullName": "Pari P.", "phone": "+92 300 1234567" }` (fullName 2–100 required; phone ≤30 optional). Response: updated `UserDto`.
A user cannot change their own role, email or active flag here.

### POST `/api/auth/me/change-password` — any logged-in role
Request `{ "currentPassword": "...", "newPassword": "NewPass123" }`. Response `data: null`.
Errors: 400 with `fieldErrors.currentPassword` = ["Current password is incorrect."] or `fieldErrors.newPassword` (rule: ≥ 8 chars, at least one letter and one digit; must differ from current).

**Password hashing:** BCrypt.Net-Next, work factor 11. Plaintext is never stored, logged or returned.
**JWT:** HS256, claims `sub`(id), `name`, `email`, `role`, `jti`; lifetime `Jwt:ExpiryMinutes` (480).

## 5. Module 1 — User management (`UsersController`, route `/api/users`)

`UserDto = { id, fullName, email, role, phone, isActive, lastLoginAt, createdAt }` (never contains a password or hash).

| Method + route | Roles | Purpose |
|---|---|---|
| GET `/api/users` | Administrator | **paged** list. Filters `search` (fullName, email), `role`, `isActive`. Sorted by `fullName`. |
| GET `/api/users/field-staff` | Administrator, Planner | array of `{ id, fullName, phone }` of **active FieldStaff**, sorted by name (assignment drop-down). |
| GET `/api/users/{id}` | Administrator | one `UserDto`. 404 if missing. |
| POST `/api/users` | Administrator | create. 201 + `UserDto`. |
| PUT `/api/users/{id}` | Administrator | update `fullName, email, role, phone, isActive`. |
| PATCH `/api/users/{id}/status` | Administrator | `{ "isActive": false }` → updated `UserDto`. |
| POST `/api/users/{id}/reset-password` | Administrator | `{ "newPassword": "..." }` → `data: null`. |
| DELETE `/api/users/{id}` | Administrator | hard delete **only if nothing references the user**; otherwise 409 `HAS_DEPENDENTS` ("deactivate instead"). |

Create request:
```json
{ "fullName": "Hamza Ali", "email": "hamza@fieldflow.test", "password": "Welcome123", "role": "FieldStaff", "phone": null, "isActive": true }
```
Rules: `fullName` 2–100; `email` valid ≤190 and unique (409 `DUPLICATE` with `fieldErrors.email`); `password` ≥8 chars with a letter and a digit; `role` ∈ `Administrator|Planner|FieldStaff`; `phone` ≤30.
Business rules (409 `BUSINESS_RULE_VIOLATION`): an administrator cannot deactivate, delete or demote **themselves**; the **last active administrator** cannot be deactivated/demoted/deleted.
Deactivating a user takes effect immediately: their next request fails with 401 `UNAUTHORIZED` (the token validator checks `is_active`).

## 6. Module 2 — Customers (`CustomersController`, route `/api/customers`) — Roles: Administrator, Planner

`CustomerDto = { id, name, contactName, email, phone, notes, siteCount, createdAt, updatedAt }`

| Method + route | Purpose |
|---|---|
| GET `/api/customers` | **paged**. Filters `search` (name, contactName, email, phone). `sort`: `name` (default) `-name` `createdAt` `-createdAt`. |
| GET `/api/customers/lookup` | all customers as `[{ "id": 1, "name": "Indus Textiles Ltd" }]` sorted by name (drop-downs). |
| GET `/api/customers/{id}` | one `CustomerDto`. |
| POST `/api/customers` | create → 201. |
| PUT `/api/customers/{id}` | replace all editable fields. |
| DELETE `/api/customers/{id}` | 409 `HAS_DEPENDENTS` if the customer still has sites. |

Request (create and update):
```json
{ "name": "Green Valley Farms", "contactName": "Tariq Chaudhry", "email": "tariq@greenvalley.example", "phone": "+92 300 5550303", "notes": null }
```
Rules: `name` required 1–150, unique (409 `DUPLICATE`, `fieldErrors.name`); `contactName` ≤100; `email` valid ≤190; `phone` ≤30; `notes` ≤500.

## 7. Module 2 — Sites (`SitesController`, route `/api/sites`) — Roles: Administrator, Planner

`SiteDto = { id, customerId, customerName, name, addressLine, city, postalCode, latitude, longitude, contactName, contactPhone, accessNotes, createdAt, updatedAt }`

| Method + route | Purpose |
|---|---|
| GET `/api/sites` | **paged**. Filters `customerId`, `city` (exact, case-insensitive), `search` (name, addressLine, city, customerName). `sort`: `name` (default) `-name` `city` `-city`. |
| GET `/api/sites/lookup` | optional `customerId`. Array of `{ id, name, customerId, customerName, address, latitude, longitude }` where `address` = `"addressLine, city"`. Sorted by customerName, name. |
| GET `/api/sites/{id}` | one `SiteDto`. |
| POST `/api/sites` | create → 201. |
| PUT `/api/sites/{id}` | replace all editable fields (the customer may be changed). |
| DELETE `/api/sites/{id}` | 409 `HAS_DEPENDENTS` if any job uses the site. |

Request:
```json
{ "customerId": 3, "name": "North Field", "addressLine": "Gadap Road, near Bolan Mor", "city": "Karachi", "postalCode": null,
  "latitude": 25.012, "longitude": 67.105, "contactName": "Farm Supervisor", "contactPhone": "+92 300 5550304", "accessNotes": "4x4 recommended after rain." }
```
Rules: `customerId` must exist (400 `fieldErrors.customerId`); `name` 1–150, unique **per customer** (409 `DUPLICATE`); `addressLine` 1–255; `city` 1–100; `postalCode` ≤20; `latitude` −90…90 and `longitude` −180…180 **required**; contact fields ≤100/≤30; `accessNotes` ≤500.

## 8. Module 3 — Jobs (`JobsController`, route `/api/jobs`) — Roles: Administrator, Planner

Types (also in `core/models/jobs.ts`, `Contracts/SharedContracts.cs`):
```ts
JobSummary = { id, title, jobDate, windowStart, windowEnd, priority, status, siteId, siteName, siteAddress,
               customerId, customerName, assignedUserId|null, assignedUserName|null, rowVersion }
JobDetail  = JobSummary + { description, failureReason, siteLatitude, siteLongitude, siteContactName, siteContactPhone,
               accessNotes, customerContactName, customerPhone, customerEmail, startedAt, finishedAt,
               createdByUserId, createdByName, createdAt, updatedAt }
priority ∈ Low | Normal | High | Urgent        status ∈ Created | Assigned | Started | Completed | Failed
```
`rowVersion` increases by 1 on **every** change of the job row. Clients send back the value they last saw.

| Method + route | Purpose |
|---|---|
| GET `/api/jobs` | **paged** `JobSummary`. Filters: `dateFrom`, `dateTo` (inclusive), `status`, `priority`, `assignedUserId`, `unassigned=true` (= status Created), `overdue=true` (see Dashboard definition), `siteId`, `customerId`, `search` (title, siteName, customerName). `sort`: `jobDate` (default; then windowStart, then id) `-jobDate` `priority` `-priority` `status` `title`. |
| GET `/api/jobs/{id}` | `JobDetail`. |
| POST `/api/jobs` | create → 201 `JobDetail`. |
| PUT `/api/jobs/{id}` | edit title/description/site/date/window/priority. Only while status is `Created` or `Assigned`. |
| DELETE `/api/jobs/{id}` | only while `Created` or `Assigned` (history rows are deleted with it). Otherwise 409 `BUSINESS_RULE_VIOLATION`. |
| POST `/api/jobs/{id}/assign` | assign or **re-assign**. Body `{ "assignedUserId": 3, "rowVersion": 2 }` → `JobDetail`. |
| POST `/api/jobs/{id}/unassign` | back to Created. Body `{ "rowVersion": 3 }` → `JobDetail`. |
| GET `/api/jobs/{id}/history` | array of history entries, oldest first. |

Create request:
```json
{ "title": "Replace HVAC filters", "description": "Replace all 12 filters on level 2.", "siteId": 3, "jobDate": "2026-12-21",
  "windowStart": "11:30", "windowEnd": "13:00", "priority": "Normal", "assignedUserId": null }
```
Rules: `title` 1–150; `description` ≤2000; `siteId` exists; `jobDate` must be **today or later** (company date) on create, and on update only when the date is changed;
`windowEnd` > `windowStart` (400, `fieldErrors.windowEnd`); `priority` in list; `assignedUserId` optional — when given it must be an **active FieldStaff** user and the job is created directly in status `Assigned` (history gets two rows: `null→Created`, `Created→Assigned`); otherwise `Created`.
`PUT` body = the same fields **without** `assignedUserId` **plus** `rowVersion`.
Update/assign/unassign errors: 409 `CONCURRENCY_CONFLICT` (stale `rowVersion`), 409 `INVALID_STATUS_TRANSITION`, 409 `BUSINESS_RULE_VIOLATION` (e.g. editing a Started job; assigning to the person already assigned), 400 (`fieldErrors.assignedUserId`: not an active field staff member).
Assign semantics: `Created → Assigned` or `Assigned → Assigned` (re-assignment; history note `"Reassigned from Bilal Ahmed to Ayesha Khan"`). Not allowed from Started/Completed/Failed.

History entry:
```json
{ "id": 9, "oldStatus": "Created", "newStatus": "Assigned", "changedByUserId": 2, "changedByName": "Pari Planner",
  "assignedUserId": 3, "assignedUserName": "Ayesha Khan", "note": null, "changedAt": "2026-12-19T08:05:00.000Z" }
```

**Two planners, one job (teacher's question).** See ARCHITECTURE §J. Example: both load job 5 (`rowVersion: 2`). Planner A assigns it to Ayesha → success, row is now version 3. Planner B submits `assign` to Bilal with `rowVersion: 2` → **409 `CONCURRENCY_CONFLICT`**
(`"This job was changed by someone else while you were looking at it. Reload it and try again."`); nothing is written. If they press at the exact same instant, the row lock (`SELECT … FOR UPDATE`) makes one wait for the other, then the same check applies.

## 9. Module 3 — Schedule (`ScheduleController`, route `/api/schedule`) — Roles: Administrator, Planner

### GET `/api/schedule/day?date=2026-12-21` (`date` optional, default today)
```json
{ "date": "2026-12-21",
  "staff": [ { "userId": 3, "fullName": "Ayesha Khan", "phone": "+92 300 0000003", "isOnDuty": true, "jobs": [ /* JobSummary, ordered by windowStart then priority */ ] } ],
  "unassigned": [ /* JobSummary with status Created on that date */ ] }
```
`staff` contains **every active FieldStaff** (even with no jobs), sorted by name. Jobs of any status are included.

### GET `/api/schedule/week?weekStart=2026-12-21` (`weekStart` optional → Monday of the current week; must be a Monday, else 400)
```json
{ "weekStart": "2026-12-21", "weekEnd": "2026-12-27", "days": ["2026-12-21", "...", "2026-12-27"],
  "staff": [ { "userId": 3, "fullName": "Ayesha Khan", "jobsByDate": { "2026-12-21": [ /* JobSummary */ ], "2026-12-22": [] } } ],
  "unassigned": { "2026-12-21": [ /* JobSummary */ ], "2026-12-22": [] } }
```
All 7 date keys are always present in `jobsByDate` and `unassigned`.

## 10. Module 3 — Dashboard (`DashboardController`) — Roles: Administrator, Planner

### GET `/api/dashboard/summary?date=2026-12-21` (`date` optional, default today)
```json
{ "date": "2026-12-21", "completedToday": 4, "inProgress": 2, "overdue": 3, "unassigned": 5, "failedToday": 1, "totalToday": 14, "staffOnDuty": 3 }
```
Computed **in SQL on the server** (never by downloading jobs). Exact definitions (`D` = requested date, `now` = company-local time):

| Field | Definition |
|---|---|
| `completedToday` | jobs with `job_date = D` and status `Completed` |
| `failedToday` | jobs with `job_date = D` and status `Failed` |
| `totalToday` | jobs with `job_date = D` (any status) |
| `inProgress` | jobs with status `Started` (any date) |
| `overdue` | `JobSql.OverduePredicate`: status in (Created, Assigned, Started) **and** (`job_date < today` **or** (`job_date = today` and `window_end < now`)). Uses the real today/now, not `D`. |
| `unassigned` | status `Created` and `job_date >= today` |
| `staffOnDuty` | number of open duty sessions that have not timed out |

## 11. Module 3 — Live map data (`MapController`, route `/api/map`) — Roles: Administrator, Planner

### GET `/api/map/staff-positions`
Array with one entry per staff member who has an **open duty session** and at least one ping, whose last ping is newer than `Tracking:HideAfterMinutes` (30):
```json
[ { "userId": 3, "fullName": "Ayesha Khan", "phone": "+92 300 0000003", "latitude": 24.8138, "longitude": 67.0299, "accuracyMeters": 8.0,
    "lastPingAt": "2026-12-20T10:15:30.000Z", "ageSeconds": 20, "isStale": false, "dutyStartedAt": "2026-12-20T04:00:00.000Z",
    "currentJob": { "id": 2, "title": "Replace HVAC filters", "siteName": "Main Building", "status": "Started",
                    "windowStart": "11:30", "windowEnd": "13:00", "siteLatitude": 24.8138, "siteLongitude": 67.0299 } } ]
```
`currentJob` = the staff member's job in status `Started` (a person can have at most one), else `null`. `isStale` = `ageSeconds > Tracking:StaleAfterSeconds` (180).
Only the **latest** ping per person is returned — this endpoint never exposes location history. The Angular map polls it every 15 s.
(Module 3 reads `duty_sessions` and `location_pings`, which Module 4 writes. SQL is in Module 3's repository.)

## 12. Module 4 — Field app (`FieldJobsController`, `DutyController`, `LocationController`, `ReportsController`, `FilesController`)

### Field jobs — Roles: **FieldStaff only**
| Method + route | Purpose |
|---|---|
| GET `/api/field/jobs?date=2026-12-21` | **My** jobs → `JobSummary[]` in working order (`JobSql.FieldOrder`). `date` omitted or = today ⇒ also includes **carried-over** jobs: mine from earlier dates still `Assigned` or `Started`. Other dates: only that date. Never returns `Created` jobs or other people's jobs. |
| GET `/api/field/jobs/{id}` | `JobDetail` of my job. 403 `FORBIDDEN` if it belongs to someone else; 404 if missing. |
| POST `/api/field/jobs/{id}/start` | `Assigned → Started`. No body. → `JobDetail`. |
| POST `/api/field/jobs/{id}/fail` | `Assigned|Started → Failed`. Body `{ "reason": "Customer premises closed" }` (1–500 chars). → `JobDetail`. |
| POST `/api/field/jobs/{id}/complete` | `Started → Completed` **together with** the report, atomically. `multipart/form-data`. → `JobReport` (201). |

Start extra rules (409 `BUSINESS_RULE_VIOLATION`): the job's `jobDate` must not be in the future ("This job is scheduled for a later date."); you may have only **one** `Started` job at a time ("Finish your current job first.").
Errors common to all: 403 `FORBIDDEN` (not my job), 409 `INVALID_STATUS_TRANSITION` (e.g. start a Completed job, start a `Created` job, complete a job that was never started), 409 `CONCURRENCY_CONFLICT` is **not** used here (field staff are the only ones who can move the job once it is Started).

**Complete — multipart fields**

| Field | Type | Rules |
|---|---|---|
| `clientSubmissionId` | text (GUID) | required. Generated once per report on the phone and re-sent on every retry. |
| `notes` | text | required, 1–2000 chars |
| `photos` | file ×1…5 (repeat the field name) | JPEG/PNG/WebP (checked by file signature, not by name), each ≤ 8 MB |
| `signature` | file ×1 | PNG, ≤ 1 MB |

Idempotency: if a report with the same `clientSubmissionId` already exists for this job, the server returns that report with 200 **without saving anything again** (so a retry after a lost response is safe). A different submission for a job that already has a report → 409 `INVALID_STATUS_TRANSITION`.
Errors: 400 `VALIDATION_ERROR` (`fieldErrors.notes`, `fieldErrors.photos`, `fieldErrors.signature`), 413 `PAYLOAD_TOO_LARGE`, 415 `UNSUPPORTED_MEDIA_TYPE`. Nothing is saved if any check fails (files written to disk are removed; the database part is one transaction).

`JobReport`:
```json
{ "id": 1, "jobId": 1, "notes": "Readings within tolerance.", "submittedByUserId": 3, "submittedByName": "Ayesha Khan", "submittedAt": "2026-12-20T07:00:00.000Z",
  "photos": [ { "id": 1, "kind": "Photo", "url": "/api/files/1", "contentType": "image/jpeg", "sizeBytes": 19916 } ],
  "signature": { "id": 2, "kind": "Signature", "url": "/api/files/2", "contentType": "image/png", "sizeBytes": 2682 } }
```

### Reports and files
| Method + route | Roles | Purpose |
|---|---|---|
| GET `/api/jobs/{jobId}/report` | Administrator, Planner, FieldStaff (own job only → else 403) | the `JobReport`; 404 `NOT_FOUND` if the job has no report. |
| GET `/api/files/{fileId}` | same rule as above (file → report → job) | streams the image bytes with its `Content-Type`, `Cache-Control: private, max-age=3600`. Errors are the normal JSON envelope. |

### Duty (on/off duty) — Roles: FieldStaff
`DutyState = { "onDuty": true, "sessionId": 5, "startedAt": "2026-12-20T04:00:00.000Z" }` (off duty: `{ "onDuty": false, "sessionId": null, "startedAt": null }`).

| Method + route | Purpose |
|---|---|
| GET `/api/field/duty` | current state. |
| POST `/api/field/duty/start` | go on duty (idempotent: already on duty → returns the open session). |
| POST `/api/field/duty/end` | go off duty (idempotent). Also used by the logout hook. |

A session open longer than `Tracking:MaxDutyHours` (16 h) is closed automatically (`end_reason = AutoTimeout`) the next time anybody touches it, and is ignored by the map.

### Location — Roles: FieldStaff
### POST `/api/field/location-pings`
Request `{ "latitude": 24.8138, "longitude": 67.0299, "accuracyMeters": 12.5 }` (`accuracyMeters` optional ≥0). Response 200 `{ "recordedAt": "2026-12-20T10:15:30.123Z" }`.
The staff member is taken from the **token**, never from the body. `recorded_at` is the server's clock.
Errors: 409 `NOT_ON_DUTY` (no open duty session — the ping is **not** stored), 400 (coordinates out of range).
The phone sends one ping every 30 s while on duty and the app is open; failed pings are dropped, not queued.

## 13. System endpoints

| Method + route | Auth | Response |
|---|---|---|
| GET `/api/health` | Anonymous | `{ "status": "Healthy", "database": "Connected", "serverTimeUtc": "..." }`; 503 `DATABASE_UNAVAILABLE` if MySQL is down |
| GET `/api/meta` | Anonymous | `{ "companyTimeZone": "Asia/Karachi", "today": "2026-12-20", "serverTimeUtc": "..." }` |

## 14. Endpoint index (quick reference — 50 endpoints)

| # | Method + route | Roles | Module |
|---|---|---|---|
| 1 | POST /api/auth/login | Anonymous | 1 |
| 2 | POST /api/auth/logout | any | 1 |
| 3 | GET /api/auth/me | any | 1 |
| 4 | PUT /api/auth/me/profile | any | 1 |
| 5 | POST /api/auth/me/change-password | any | 1 |
| 6 | GET /api/users | A | 1 |
| 7 | GET /api/users/field-staff | A, P | 1 |
| 8 | GET /api/users/{id} | A | 1 |
| 9 | POST /api/users | A | 1 |
| 10 | PUT /api/users/{id} | A | 1 |
| 11 | PATCH /api/users/{id}/status | A | 1 |
| 12 | POST /api/users/{id}/reset-password | A | 1 |
| 13 | DELETE /api/users/{id} | A | 1 |
| 14 | GET /api/customers | A, P | 2 |
| 15 | GET /api/customers/lookup | A, P | 2 |
| 16 | GET /api/customers/{id} | A, P | 2 |
| 17 | POST /api/customers | A, P | 2 |
| 18 | PUT /api/customers/{id} | A, P | 2 |
| 19 | DELETE /api/customers/{id} | A, P | 2 |
| 20 | GET /api/sites | A, P | 2 |
| 21 | GET /api/sites/lookup | A, P | 2 |
| 22 | GET /api/sites/{id} | A, P | 2 |
| 23 | POST /api/sites | A, P | 2 |
| 24 | PUT /api/sites/{id} | A, P | 2 |
| 25 | DELETE /api/sites/{id} | A, P | 2 |
| 26 | GET /api/jobs | A, P | 3 |
| 27 | GET /api/jobs/{id} | A, P | 3 |
| 28 | POST /api/jobs | A, P | 3 |
| 29 | PUT /api/jobs/{id} | A, P | 3 |
| 30 | DELETE /api/jobs/{id} | A, P | 3 |
| 31 | POST /api/jobs/{id}/assign | A, P | 3 |
| 32 | POST /api/jobs/{id}/unassign | A, P | 3 |
| 33 | GET /api/jobs/{id}/history | A, P | 3 |
| 34 | GET /api/schedule/day | A, P | 3 |
| 35 | GET /api/schedule/week | A, P | 3 |
| 36 | GET /api/dashboard/summary | A, P | 3 |
| 37 | GET /api/map/staff-positions | A, P | 3 |
| 38 | GET /api/field/jobs | F | 4 |
| 39 | GET /api/field/jobs/{id} | F | 4 |
| 40 | POST /api/field/jobs/{id}/start | F | 4 |
| 41 | POST /api/field/jobs/{id}/fail | F | 4 |
| 42 | POST /api/field/jobs/{id}/complete | F | 4 |
| 43 | GET /api/jobs/{jobId}/report | A, P, F(own) | 4 |
| 44 | GET /api/files/{fileId} | A, P, F(own) | 4 |
| 45 | GET /api/field/duty | F | 4 |
| 46 | POST /api/field/duty/start | F | 4 |
| 47 | POST /api/field/duty/end | F | 4 |
| 48 | POST /api/field/location-pings | F | 4 |
| 49 | GET /api/health | Anonymous | shared |
| 50 | GET /api/meta | Anonymous | shared |

(A = Administrator, P = Planner, F = FieldStaff.)

## 15. Route-ordering note for controllers

`GET /api/users/field-staff`, `/api/customers/lookup`, `/api/sites/lookup` are literal routes next to `/{id}`. Declare `{id}` with an `int` constraint
(`[HttpGet("{id:int}")]`) so the literal routes never collide.
