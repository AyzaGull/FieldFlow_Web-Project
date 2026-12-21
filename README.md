# FieldFlow

| Student | Roll number | Contribution |
| --- | --- | ---: |
| Ayza Gull | BITF24M531 | 25% |
| Bisma | BITF24M535 | 25% |
| Amna Naseem | BITF24M536 | 25% |
| Dania Maryam | BITF24M537 | 25% |
| **Total** | | **100%** |

DI-322 Web Technologies · Project 3

A dispatcher schedules site visits. A field worker records outcomes on a phone and can submit an open report during a connection outage. The office can inspect signed reports and see recent positions during active shifts.

**Start here** with a disposable local database. The schema script drops the FieldFlow tables. Copy existing data and report files elsewhere before running it.

## Prerequisites

- MySQL Community Server 8.0.16+ with the mysql client. Use MySQL 8 for the supplied collation, checks and generated columns.
- .NET 10 SDK, Git and Node.js 24.15+ on the 24.x line with npm. Angular CLI 22 is installed locally.
- A current browser with IndexedDB, canvas and geolocation. Allow outbound map tiles for a basemap.

## 1. Load the database

From the extracted FieldFlow directory in Bash or Windows Command Prompt, run the following commands. PowerShell users can open Command Prompt with cmd.exe first.

```sh
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
mysql -u root -p < database/create_app_user.sql
```

The scripts create fieldflow, add six users and fourteen jobs, and grant four data permissions to fieldflow_app on localhost. The sample uses fieldflow_pass. Both the password and the signing key are development examples. The seed uses the MySQL session date, so keep it aligned with Asia/Karachi. Seed images ship under backend/FieldFlow.API/storage/seed.

## Quick launch after database setup

Double-click Start-FieldFlow.cmd on Windows or run `node start.mjs` from the project root. This builds the API, installs missing frontend dependencies, starts both servers and checks connectivity. Open http://localhost:4200 after the ready message. If you use this launcher, skip sections 2 and 3. See [START_HERE.md](START_HERE.md) for the submission index.

## 2. Start the API

```sh
cd backend/FieldFlow.API
dotnet restore
dotnet build
dotnet run --no-build
```

Keep the terminal open. Check [health](http://localhost:5080/api/health) for Healthy and Connected. Open [Swagger](http://localhost:5080/swagger), run POST /api/auth/login and paste only the accessToken into Authorize. [Swagger JSON](http://localhost:5080/swagger/v1/swagger.json) includes all 50 API operations and a root redirect.

## 3. Start Angular

In a second terminal from the project root, run the following commands.

```sh
cd frontend/fieldflow-angular
npm ci
npx ng serve
```

Open [FieldFlow](http://localhost:4200). The development proxy sends /api/** to http://localhost:5080. Use separate browser profiles for the office and field accounts because each profile shares one login across its tabs.

| Account | Password | Access |
| --- | --- | --- |
| admin@fieldflow.test | Admin@123 | Administrator |
| planner@fieldflow.test | Planner@123 | Planner |
| ayesha.khan@fieldflow.test | Staff@123 | Field staff, started job 2 |
| bilal.ahmed@fieldflow.test | Staff@123 | Field staff, started job 4 |
| sara.malik@fieldflow.test | Staff@123 | Field staff, assigned job 8 |
| old.staff@fieldflow.test | Staff@123 | Inactive, expect 403 |

## Phone demo

On a trusted local network run `npx ng serve --host 0.0.0.0 --ssl` instead of the normal serve command. Use https://YOUR-LAN-IP:4200 on a phone on the same network. For geolocation and secure browser APIs, use a trusted certificate covering the LAN address via --ssl-cert and --ssl-key. A browser warning bypass may leave these features unavailable. Keep the API on localhost behind the proxy. Stop the development server after the demo.

Keep the field page open and allow location access when starting duty. For the offline demonstration, load the started job and report first. Turn off networking, submit, then restore networking in the same profile. Clearing site data deletes pending reports. If you stop duty while offline, keep the page open and reconnect. Use Retry stop if the server has not confirmed the stop.

## Configuration and troubleshooting

- Override ConnectionStrings__Default, Jwt__SigningKey, Company__TimeZone, Storage__RootPath and Tracking__RetentionDays in the API process environment. Use a new random signing key of at least 32 bytes outside the local demo. Keep DateTimeKind=Utc in the connection string. Never commit real credentials.
- A 503 on health usually means MySQL is stopped or the local grant differs from the connection string. Test with `mysql -h localhost -u fieldflow_app -p fieldflow`. CREATE USER IF NOT EXISTS leaves an existing password unchanged.
- If Angular shows an HTML response for an API call, restart ng serve from the Angular directory with proxy.conf.json. Check that port 5080 is free and the API is running.
- If map pins disappear, check the last ping, duty status and location permission. Seeded positions age out after 30 minutes. A blank basemap can mean tile access is blocked.
- For a missing image, launch the API from its project directory, verify storage/seed and ensure the process can write to storage/jobs. Keep the database and image directory together when backing up.
- After resetting a demo database, use a fresh browser profile. Old tokens and queued reports can reference reused numeric IDs.

## Verification and study

Run `npx ng test --watch=false`, `npx ng build -c development` and `npx ng build` in the Angular directory. The integration tests mutate data. Use a separate fresh seed per script. See [test report](docs/TEST_REPORT.md), [five-minute demo](docs/DEMO_SCRIPT.md), [viva guide](docs/VIVA_GUIDE.md), [decisions](docs/DECISIONS.md), [specification](docs/PROJECT_SPECIFICATION.md), [architecture](docs/ARCHITECTURE.md), [contracts](docs/API_CONTRACTS.md) and [wireframes](docs/WIREFRAMES.md).

**Tested on** Debian 13, .NET SDK 10.0.405, MySQL 8.0.46, Node 24.24.0, Angular core 22.3.4 and headless Chromium 158. The phone layout was tested using browser emulation.
