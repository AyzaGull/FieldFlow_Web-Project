# FieldFlow — Architecture (v1.0, FROZEN)

Everything in this document is a **decision already made**. Module developers follow it; they do not re-open it.
Each decision has a one-line *why* so that the person who owns the code can defend it in the viva.

## 1. The system in one picture

`docs/diagrams/architecture.png` (source: `architecture.dot`). In words:

```
 Planner / Admin (desktop browser)        Field staff (phone browser)
              \                                   /
               \_______ ONE Angular app _________/            (static files, lazy-loaded feature areas)
                                  |   HTTPS/JSON  + JWT
                         ONE ASP.NET Core Web API             (Controllers -> Services -> Repositories(Dapper))
                                  |
                        ONE MySQL database  +  ./storage/ folder for photo & signature files
```
Leaflet + OpenStreetMap tiles are loaded by the browser directly from `tile.openstreetmap.org` (no key, no backend involvement).

## 2. Technology stack and pinned versions

| Layer | Choice | Version | Why |
|---|---|---|---|
| Frontend framework | Angular (standalone components, signals, lazy routes) | **22.x** (`@angular/*` ^22.3) | mandatory; current stable |
| Language | TypeScript | ~6.0 (the version Angular 22's CLI installs) | mandatory |
| UI components | Angular Material (Material 3 theme) + CDK | **22.x** (same major as Angular) | one consistent component set, accessible, themeable |
| Icons / font | `material-icons`, `@fontsource-variable/inter` (npm, bundled) | 1.13.x / 5.x | works offline, no CDN |
| Maps | Leaflet + OpenStreetMap tiles | **leaflet 1.9.4**, `@types/leaflet` 1.9.x | free, no API key |
| Signature | `signature_pad` | **5.1.x** | small, touch-friendly canvas |
| Offline queue | `idb-keyval` (IndexedDB) | **6.3.x** | blobs do not fit in localStorage |
| Backend | ASP.NET Core Web API, C# | **.NET 10 (LTS)**, `net10.0` | required framework |
| Data access | Dapper | **2.1.35** | mandatory; ALL SQL goes through Dapper |
| MySQL driver | MySqlConnector | **2.6.2** | the maintained async driver Dapper is normally used with |
| Auth | Microsoft.AspNetCore.Authentication.JwtBearer | **10.0.0** | built-in JWT validation |
| Password hashing | BCrypt.Net-Next | **4.0.3** | adaptive hash with salt |
| API docs | Swashbuckle.AspNetCore (Swagger UI) | **6.9.0** | mandatory Swagger; 6.x uses the stable OpenApi 1.x object model |
| Database | MySQL | **8.0.16+** (8.4 LTS recommended) | mandatory; needs CHECK constraints, expression defaults, generated columns |
| VCS | Git | any | mandatory |

The supplied shared kernel was integrated with all four modules. See [decisions](DECISIONS.md) and [verification](TEST_REPORT.md) for package changes and runtime checks.

## 3. Repository layout

| Folder | Responsibility |
| --- | --- |
| database | Schema, relative-date seed and local application account |
| backend/FieldFlow.API/Common and Contracts | Error handling, response types, user and job views |
| backend/FieldFlow.API/Infrastructure | Authentication, Dapper, transactions, clock, storage and job transitions |
| backend/FieldFlow.API/Modules | Auth, Customers, Jobs and Field. Controllers, services, interfaces, repositories and DTOs live together per module. |
| frontend/fieldflow-angular/src/app | Core typed API clients and guards, shared UI, role layouts, lazy features |
| tests | Repeatable fresh-seed API and browser scenarios |

## 4. Backend architecture (B)

Layers, one direction only: **Controller → Service → Repository → Dapper/MySQL**.

| Layer | Does | Must not |
|---|---|---|
| Controller (`ApiControllerBase`) | route, `[Authorize(Roles=…)]`, bind + validate DTO, call ONE service method, return `OkData(...)` / `CreatedData(...)` | contain SQL or business rules |
| Service | business rules, orchestration, throws `AppException` subclasses, opens the transaction when several writes must be atomic | know about HTTP |
| Repository | SQL only (Dapper, parameterised), returns entities/DTO rows | contain rules, throw HTTP concepts |
| DTO | request/response classes per module, DataAnnotations for field rules | expose entities or password hashes |

* **Dapper everywhere.** `IDbConnectionFactory.OpenAsync()` → `await using var conn`. Parameters are always passed as objects (`new { id }`); user text is never concatenated into SQL; search uses `SqlHelpers.Contains()` as a parameter.
* **Mapping.** `DefaultTypeMap.MatchNamesWithUnderscores = true` maps `job_date` → `JobDate`. `DateOnly`/`TimeOnly` have registered handlers. DTO/entity classes use `{ get; set; }` (not positional records) so Dapper maps them reliably. Connection string has `DateTimeKind=Utc`.
* **Transactions** are opened by the service/repository that needs them (`conn.BeginTransactionAsync()`), never by controllers.
* **Dependency injection.** Each module registers its own services in `Modules/<X>/<X>Module.cs` (`AddXxxModule`). `Program.cs` calls the four methods; controllers are discovered automatically.
* **Validation, two levels.** (1) DataAnnotations on DTOs → automatic 400 in the standard envelope (field names camelCased). (2) Rules that need the database (uniqueness, existence, state) are checked in services and thrown as `RequestValidationException` / `ConflictException`. Database constraints (unique, FK, CHECK) are the last line of defence and are also mapped to 409/400 by the middleware.
* **Error handling.** `ErrorHandlingMiddleware` is the only catch-all (see API_CONTRACTS §2). Controllers never `try/catch` to hide errors.
* **Configuration.** `appsettings.json` sections: `ConnectionStrings:Default`, `Jwt`, `Company`, `Storage`, `Tracking`, `Cors`. Secrets are overridden by environment variables (`Jwt__SigningKey`, `ConnectionStrings__Default`) or `dotnet user-secrets`; the committed values are development-only.
* **Swagger.** Served at `/swagger` in every environment, with a Bearer "Authorize" button, XML comments, and the envelope/error types documented through `ProducesResponseType`. Controllers get `/// <summary>` comments so each endpoint has a description.
* **Time.** Instants in UTC; job date/window are business-local; "today/now" only from `ICompanyClock`.

## 5. Frontend architecture (A)

* **One Angular app**, standalone components, **lazy-loaded route per feature area** (`app.routes.ts`). Two shells: `OfficeShell` (sidebar, desktop first) and `FieldShell` (top bar + bottom nav, phone first).
* **Folder per feature**: `features/<name>/` holds `*.routes.ts`, `pages/` (routed components), `components/` (feature-only), `services/` (feature state/helpers if needed). Features never import from another feature's folder; shared things live in `core/` or `shared/`.
* **API access** only through the typed clients in `core/api/*.api.ts` (which use `ApiClient`, which unwraps the envelope). Components never call `HttpClient` directly and never build URLs.
* **State**: component-local `signal()`s; a small service only when two pages share data. No NgRx.
* **Auth**: `AuthStore` (signals) keeps the session; `authInterceptor` adds the Bearer token; `errorInterceptor` normalises errors to `ApiException` and handles 401; `authGuard` / `roleGuard(...)` protect routes; `guestGuard` on `/login`; `landingGuard` on `/`. The server's `landingPath` decides where each role lands.
* **The three required states** — every data view is wrapped in `<ff-state [loading] [error] [empty] (retry)>`.
* **Forms**: reactive forms; client validators; on a 400 call `applyServerErrors(form, error)` so messages appear under the right field; every save calls `NotificationService.success(...)`; every destructive action calls `ConfirmService.ask({... danger: true})`.
* **Responsive**: CSS grid/flex + Material breakpoints. Office pages work from 360 px but are *designed* for ≥1024 px; field pages are *designed* for 360–430 px, one column, 48 px minimum tap targets, bottom navigation, primary action reachable by thumb.
* **Design system**: tokens in `styles/_tokens.scss` + classes in `_components.scss` + Material theme (see DESIGN_GUIDE.md).

## 6. Decisions A–K (with reasons)

### F. Authentication (and storage of credentials)
* Login: `POST /api/auth/login` verifies the BCrypt hash, requires `is_active`, returns a JWT (HS256, 8 h) + user + `landingPath`.
* The token is stored in `localStorage` (key `fieldflow.session`) and sent as `Authorization: Bearer`. *Why:* a phone browser that is closed and reopened mid-shift must stay logged in; sessionStorage would log people out. *Trade-off:* script on the page could read it — mitigated by no third-party scripts and Angular's output escaping. A cookie-based session or refresh tokens is the "next month" improvement.
* Validation: `AddJwtBearer` checks signature, issuer, audience and expiry; `OnTokenValidated` also loads `users.is_active` so a deactivated person is rejected on their very next request.
* Authorisation: **secure by default** (`FallbackPolicy` = authenticated). Controllers narrow with `[Authorize(Roles = Roles.Office)]` etc. **Ownership** (field staff may only touch their own jobs) is enforced in services, in SQL conditions and in `JobTransitions`.
* The Angular role checks only hide menus/routes; the API never trusts them.

### G. File uploads
* Files are written under `Storage:RootPath` (default `backend/FieldFlow.API/storage/`, outside `wwwroot`, ignored by git except `seed/`): `jobs/{jobId}/photos/{guid}.jpg`, `jobs/{jobId}/signature/{guid}.png`. MySQL keeps only `stored_path` (relative), `content_type`, `size_bytes`, `original_name` (optional and left null for new uploads).
* The name is a server-generated GUID; the client file name is never used for a path. `LocalFileStorage` refuses any path that escapes the root.
* Photos: JPEG/PNG/WebP, ≤ 8 MB, ≤ 5 per report. Signature: PNG ≤ 1 MB. Type checked by **magic bytes** (`ImageSniffer`), not by extension/Content-Type. The request size limit for the complete endpoint is 40 MB (`[RequestSizeLimit]`).
* The phone shrinks photos to ≤1600 px JPEG (~0.3–1 MB) before upload — faster on weak signal and much less to retry.
* Reading a file goes through `GET /api/files/{id}` (authorised); Angular shows it with the `ffAuthImage` pipe. No public static file URL exists.
* Atomicity: one transaction locks the job, verifies the submission ID, inserts the report and records local files as they are saved. Completion and history commit together. Exceptions trigger compensating file cleanup.

### H. Location tracking and privacy
* **On duty is explicit.** Field staff press *Start duty* → row in `duty_sessions` (one open session per user, enforced by a unique generated column). *End duty* closes it. Logout runs the Angular logout hook that ends duty. A session older than 16 h is auto-closed.
* The phone calls `navigator.geolocation.watchPosition` **only while on duty and the app is open**, and posts a ping every 30 s to `POST /api/field/location-pings`. It requests a Screen Wake Lock so the phone does not sleep mid-shift where the browser supports it. Browsers cannot track in the background — documented limitation, shown to the user ("keep the app open while on duty").
* The server identifies the person **from the JWT**, stores `recorded_at` from its own clock, and **rejects pings (409 `NOT_ON_DUTY`) when there is no open session** — so tracking cannot happen at weekends or after hours unless the person chose to go on duty.
* Current positions: `GET /api/map/staff-positions` returns only the latest ping of people with an open session (office roles only). Pings older than 30 min are hidden; older than 3 min are shown grey/"stale".
* **Retention:** a hosted background service (`LocationRetentionService`, Module 4) deletes pings older than `Tracking:RetentionDays` (30) once a day.
* **Privacy answer for the teacher** (full text in PROJECT_SPECIFICATION §8): collected = latitude, longitude, accuracy, server time, only on duty; visible to Administrator and Planner only (never to other field staff); history is not exposed by any endpoint; kept 30 days; the first time a person goes on duty they see a notice explaining this and must confirm.

### I. Maps
`ff-map` (`shared/map/map.component.ts`) wraps Leaflet 1.9.4 with OSM tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, attribution shown). Markers are CSS `divIcon`s (no image assets). Uses: site location picker (Module 2, `pickable`), live staff map (Module 3, polled every 15 s), site map on the job detail (Modules 3/4). Geocoding (address → coordinates) is *not* integrated; planners click the map or type coordinates. (OSM tile policy: fine for a class project; do not bulk-download tiles.)

### J. Two planners, one job — concurrency
Chosen approach: **optimistic concurrency with a row version, backed by a row lock.**
1. Every job has `row_version` (starts at 1, +1 on every update). It is returned in `JobSummary/JobDetail` and must be sent back with `PUT`, `assign`, `unassign`.
2. `JobTransitions.ApplyAsync` runs inside a transaction: `SELECT … FOR UPDATE` locks the row, compares `row_version` with the one the planner saw, checks the state machine, updates the row (+1) and appends to `job_status_history`.
3. Result: the first planner wins; the second gets **409 `CONCURRENCY_CONFLICT`** and nothing is written. The UI reports a conflict, then reloads the job, assignee and timestamped history. *Why not pessimistic UI locks:* they need lock-release handling when a browser closes; this needs no extra table or timers.
Module 3's `PUT` uses the same check in its `UPDATE … WHERE id=@id AND row_version=@rv` (0 rows affected ⇒ 409).

### K. Offline behaviour (field app, Module 4)
Practical minimum, implemented:
1. The field shell uses browser connectivity events for the offline banner. Network errors during report submission leave the entry queued.
2. **Report completion is saved locally first.** Pressing *Submit report* first writes the whole report (notes, photos, signature blobs, `clientSubmissionId`) into IndexedDB (`idb-keyval`, store `ff-outbox`), then tries to send. Success → remove from the outbox, show "Report submitted ✓". Failure (network) → keep it, show **"Saved on this phone — not sent yet"** with a *Send now* button; the job card shows a "Waiting to send" badge, **not** "Completed".
3. **Retry** automatically on the browser `online` event, on app start, and every 60 s while there are queued items, plus the manual button. Retries reuse the same `clientSubmissionId`, so the server stores it once (idempotent).
4. If the server rejects it permanently (4xx other than 401/network — e.g. the job was reassigned), the item stays in the outbox marked **rejected** with the server message, so the user can copy their notes or discard it deliberately.
5. Start / Fail need a connection (the action remains available after a network error); location pings that fail are dropped (stale positions are useless).
6. Logging out with unsent items warns first with a confirmation dialog.
Not built (written up as next-month work): queueing Start/Fail, background sync via a service worker, conflict resolution UI.

### Other decisions
| Decision | Why |
|---|---|
| One ASP.NET project with folders, not many projects | university scale; fewer moving parts; layering by folder is still clear |
| Roles as `VARCHAR` + CHECK, statuses as strings | readable SQL, no enum↔int mapping bugs with Dapper |
| No refresh tokens | 8 h token covers a shift; fewer endpoints; documented trade-off |
| Polling (15 s) not SignalR for the map | far simpler, enough for "live", no extra infrastructure |
| Job assigned to exactly one user, one date | teacher's simplification; no double-booking checks (next-month item) |
| Field staff may not edit jobs; planners may not complete them | clear separation of duties; each action has one owner module |
| "Today" always from `/api/meta` / `ICompanyClock` | browser clock and server time zone can disagree |
| `Failed` and `Completed` are terminal | keeps the trail honest; a repeat visit = a new job |

## 7. How the seven official submission items are covered

| # | Teacher requires | Where it is covered |
|---|---|---|
| 1 | Specification document | `docs/PROJECT_SPECIFICATION.md` (scope, out-of-scope, assumptions, data model, state diagram, screens + wireframes, privacy, offline, concurrency, next month) |
| 2 | Architecture diagram as a picture | `docs/diagrams/architecture.png` (+ `er-diagram.png`, `job-state.png`, `offline-sequence.png`); sources alongside |
| 3 | Git repository, history intact | `docs/GIT_WORKFLOW.md` — one repo, each student commits their module on a branch under their own name |
| 4 | README that runs on a clean machine | root `README.md` (prerequisites, DB creation, run backend, run frontend, accounts, troubleshooting) |
| 5 | Live Swagger | served at `/swagger` by the API itself (Swashbuckle); never hand-written |
| 6 | One-page contribution statement | `docs/CONTRIBUTION_STATEMENT.md` (template; the team fills it honestly at the end) |
| 7 | 5–10 min demonstration | `docs/DEMO_SCRIPT.md` (timed script, who shows what, phone setup) |

## 8. Running on a phone for the demo
Browsers only allow **geolocation and wake lock on HTTPS or localhost**. For the phone demo run `npx ng serve --host 0.0.0.0 --ssl` (use a trusted certificate for the LAN address) and open `https://<laptop-ip>:4200`. The Angular dev server proxies `/api` to the backend, so the phone needs no other access. Alternative: any HTTPS tunnel. Details in README.
