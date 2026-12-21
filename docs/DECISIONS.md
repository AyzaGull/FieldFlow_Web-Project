# Implementation decisions

## Shared code and dependencies

This revision builds on the earlier FieldFlow source package and the attached blueprint. The database scripts match the supplied starter byte for byte. The supplied ZIP already included the kernel, schema, seed, contracts and artwork. The application reuses these. The temporary sign-in route and placeholder components were removed. NuGet flagged MySqlConnector 2.4.0 with NU1902 (GHSA-473q-m89c-ghf8). The project now pins 2.6.2, a compatible 2.x update. The final build and database tests used the new driver. The local Angular CLI reads /api/** so nested routes reach the API. The image pipe strips the /api prefix exactly once, scopes its cache to the view and releases object URLs on destruction.

## Data access

Controllers bind and authorize. Services apply rules, then call module repositories. A scoped Repository shares the Dapper connection and current transaction within one request. Customer and site operations share DirectoryService. JobsService also provides schedule, dashboard and map reads. The schedule returns day and week projections, so API_CONTRACTS gives more detail than the generic Swagger response for these two routes.

The schema comment favors deactivation. The explicit API contract also allows deleting an unreferenced account. Self-removal and removing the last active administrator are blocked. JWT validation checks both current role and activation. Logout clears the local token. It does not maintain a token revocation list. New passwords use BCrypt cost 11. The original cost-10 seed hashes remain unchanged. The application caps new passwords at 72 UTF-8 bytes.

## Assignment and reporting

A planner sends the version displayed on screen. Row locking serializes writes and a stale version gives 409. Field start also locks the worker to serialize starts of different jobs. JobTransitions is the only status writer after creation. An unassigned Created job cannot be started. An attempt to read another worker's job is forbidden.

Completion locks the job before checking the submission ID. This holds the lock during local image writes but prevents concurrent retries from both writing files. New files are tracked and removed on rollback. An abrupt process or disk failure can leave orphan files. File type checks inspect magic bytes, without performing a full image decode. The 40,000,000-byte whole request limit also applies when five individual images meet the per-photo limit.

## Privacy and offline operation

The office sees the most recent eligible point for each open shift. Positions are marked stale after 180 seconds and hidden after 30 minutes. A shift times out after 16 hours. The API rejects off-duty pings. Daily cleanup removes points older than 30 days and expired closed sessions with no remaining points. Cleanup starts one minute after host startup, so deletion occurs at a sweep, subject to host availability.

Permission is requested after a per-account notice. Ending duty stops the watcher, clock and wake lock immediately. An offline stop saves the shift start time under a per-user key. Reconnection, the Retry stop button or a fresh login checks the server shift before retrying the end request. Until acknowledged, the server can show the last location subject to the visibility limit. Keep one device per account. The API ends the current shift, so a second device switching shifts between the check and the end request could cause the newer shift to close. A phone could suspend the browser in the background. No background tracking guarantee is made.

IndexedDB stores a local outbox partitioned by user ID. A queued report retains its UUID, visit summary, notes, photos and signature until receipt or deliberate discard. A rejected report can be edited. The cached list is in memory. Offline submission works from a loaded report. A cold offline launch, offline start/fail and service-worker sync are outside this version. Storage is origin-local and unencrypted by the app. Use trusted devices and separate browser profiles. Never clear site data with unsent reports.

## Scope

The production build is a set of frontend assets. A deployment must provide HTTPS, route /api to ASP.NET Core, serve index.html for Angular routes and provision persistent storage. No external deployment or Git remote was created. The submission archive contains project sources and documentation, without build caches or developer Git metadata.
