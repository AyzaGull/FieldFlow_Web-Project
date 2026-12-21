# FieldFlow verification · 21 December 2026

The tests used local, disposable databases and synthetic seed accounts. The browser used a test geolocation. No external deployment, real customer or physical device was involved.

## Builds and integration

| Check | Result |
| --- | --- |
| .NET SDK 10.0.405 restore and build | RAN – passed with 0 warnings and 0 errors after updating MySqlConnector from 2.4.0 to 2.6.2. |
| Angular development and production builds | RAN – both passed. Production reported a Leaflet CommonJS optimization warning. Initial production bundle about 720 kB before transfer compression. |
| Angular unit tests | RAN – six passed covering local dates, time formatting and job state helpers. |
| Database scripts | RAN – MySQL Community Server 8.0.46 over loopback TCP. Schema, seed and local grant scripts succeeded. Nine tables, six users, fourteen jobs. |
| API and Angular startup | RAN – database health returned Connected. The Angular development server proxied nested API paths. |
| Swagger | RAN – fetched /swagger/v1/swagger.json. All 50 API verbs and paths matched the contract index. The separate root redirect is excluded from that count. Snapshot in swagger.json. |
| Automated API suite | RAN – 85 HTTP checks passed, including expected authorization and validation failures. The suite ran against a fresh seed. |
| Clean dependency installation | RAN – npm ci succeeded using the starter lockfile, identical to the packaged lockfile. The API restored from NuGet. |
| Browser integration | RAN – two complete passes of the expanded workflow on separate seeds. Chromium 158, 1280 × 850 and 390 × 844. External tile downloads were deliberately excluded. |
| Static checks | RAN – exercised SQL on MySQL, compared routes, checked for the development login, placeholder components, explicit any annotations, console.log and TODO markers in TS/C# source. |
| Timed human presentation and oral examination | NOT RUN – these require team members. The browser scenarios are automated rehearsals. |

## Submission package checks

- RAN – clean source extraction, Node launcher, automatic npm ci, .NET build, both health checks, Swagger UI title, 50 live routes, 85 HTTP checks, concurrent requests, Chromium workflow, six unit tests and both Angular builds passed.
- RAN – the first shutdown produced an esbuild message after the application stopped. The launcher now requests SIGINT. A repeat launch, proxy probe and shutdown completed without that error.
- RAN – checked the nine-page specification including its cover, and the one-page statement with four equal shares.
- NOT RUN – the Windows CMD wrapper and a native Windows installation. The launcher itself ran on Linux.

## Acceptance evidence

| Area | Result |
| --- | --- |
| M1 seeded identities | RAN – five successful logins, inactive 403, bad password 401. Staff and administrator landed correctly. A field account attempting office navigation returned to My jobs. |
| M1 authorization | RAN – unauthenticated users 401, planner user list 403, field office jobs 403. An existing token failed immediately after deactivation. Self-deactivation and duplicate email returned 409. No passwordHash key appeared in tested JSON. |
| M1 management | RAN – create, update, reset, change password, update profile, deactivate, delete and logout over HTTP. Created a field account using the UI. |
| M1 edge behavior | NOT RUN – separate concurrent last-admin demotion, exhaustive form messages, planner staff route in browser and forced token expiry. |
| M2 directory | RAN – CRUD for customer and site, duplicate customer and dependent-delete conflicts. Filtered customers and sites, exercised lookup endpoints, created a customer and picked and saved site coordinates in the UI. Empty search showed the empty state. |
| M2 edge behavior | NOT RUN – exhaustive sort and pagination permutations, duplicate site race, all coordinate boundaries and stopped-server visual states. |
| M3 edits and assignment | RAN – invalid window 400, create/edit, assignment, stale write 409, reassign, unassign, four expected history entries on the test job, delete. A second browser tab displayed a conflict and refreshed to Ayesha after the first assigned her. |
| M3 office views | RAN – day assignment, seven day columns plus staff column, dashboard two in progress, map two seeded markers and selected worker’s job site. Protected seed photo and signature rendered. |
| Concurrent writes | RAN – competing assignments and two starts for one worker each returned 200 and 409. A simultaneous report retry returned 201 and 200 with identical reports and one completion event. SQL counted two reports and four files including the seed. |
| Job restrictions | RAN – a past date returned 400 and editing a started job returned 409. |
| M3 edge behavior | NOT RUN – every dashboard count against manual SQL and a 30-minute map expiry wait. |
| M4 jobs | RAN – job 9 carried over. Wrong-owner job and image requests returned 403. Second start, future start and completed start returned 409. Started job 8, rejected a blank failure reason, then recorded failure. |
| M4 files | RAN – fake image 415, oversized photo 413, valid report 201, same submission retry 200. One Completed history entry for job 2. Retrieved a protected signature. |
| M4 offline | RAN – attached seed image, drew a test signature, switched browser offline, submitted, verified Waiting to send, restored connectivity, observed automatic success. Field list width 390 px at a 390 px viewport. |
| M4 duty | RAN – simulated browser permission, restoration of a seeded shift, manual end and logout. An offline stop halted local tracking, showed a retry message and received server acknowledgement on reconnect. HTTP off-duty ping 409, on-duty ping 200 and map visibility verified. |
| M4 retention | RAN – inserted a 32-day-old point on a closed test session. The real hosted worker removed one point and one old session during its first sweep. Six recent points remained. A synthetic 17-hour shift closed at exactly 16 hours with AutoTimeout. |
| M4 device and failure edges | NOT RUN – physical phone GPS, real camera, wake lock, trusted HTTPS, exact 30-second cadence, denied permission, 24-hour repeat sweep, disk exhaustion, rejected-item editing and duplicate manual send clicks. |
| Third-party basemap | NOT RUN – browser tests excluded external HTTPS. Leaflet map controls, local markers and click coordinates were exercised independently. |

## Repeating the checks

Use a disposable local instance. The smoke, concurrency and browser scripts make real writes, including password, job and report changes. **Reset the demo database before each script**, as described in the root README. Close old field sessions first. The seed is intended for development only.

From the project root with Python 3.12 and the API running, run the commands below. The contract script reads the saved snapshot. Supply a downloaded live JSON path as the first argument to check another build.

```sh
python -m pip install requests playwright
python tests/contract.py
python tests/smoke.py
```

Reset the seed and run `python tests/concurrency.py`. Each pair of requests starts at a thread barrier. The check validates the final state as well as HTTP responses.

After resetting the database again and starting the Angular development server on localhost, run the browser scenario.

```sh
python -m playwright install chromium
python tests/browser.py
```

The test environment used a headless Chromium executable provided through CHROMIUM_PATH because the Playwright binary download was unavailable. FIELDFLOW_UI can point to a different local HTTP development origin. The expected 404 for a job without a report is handled by the No report yet panel.

For retention verification on a fresh seed, insert these rows before starting the API. Check the service log after about one minute and verify both old records are gone.

```sql
USE fieldflow;
INSERT INTO duty_sessions(user_id,started_at,ended_at,end_reason)
VALUES(5,UTC_TIMESTAMP(3)-INTERVAL 33 DAY,UTC_TIMESTAMP(3)-INTERVAL 31 DAY,'Manual');
SET @session_id=LAST_INSERT_ID();
INSERT INTO location_pings(user_id,duty_session_id,latitude,longitude,recorded_at)
VALUES(5,@session_id,31,74,UTC_TIMESTAMP(3)-INTERVAL 32 DAY);
SELECT COUNT(*) FROM location_pings WHERE duty_session_id=@session_id;
SELECT COUNT(*) FROM duty_sessions WHERE id=@session_id;
```
