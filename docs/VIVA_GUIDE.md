# FieldFlow viva guide

Practice by tracing one click through the code. Explain what the server can trust, what could go wrong, and what the user sees. Run each proposed change on a separate branch with test data.

Paths below use the API project and Angular src/app as their starting points.

## M1 · Identity and users

### One-minute explanation

When a worker signs in, the login form sends the email and password to the API. AuthService retrieves the stored hash and asks BCrypt to verify the password. An unknown email also incurs a verification step. Once the account is active, the server records the login time and signs a token containing the user ID and role. Angular stores the session, takes the worker to My jobs, and supplies the token on API requests. The API checks the signature, lifetime and database account before granting access. An administrator can switch an account off immediately. The administrator list also protects against a mistake that could leave the office with no administrator.

### File walkthrough

Start at features/auth/pages/login-page.component.ts. Follow core/api/auth.api.ts into Modules/Auth/AuthController.cs, AuthService.cs and UserRepository.cs. Find token creation in Infrastructure/Auth/JwtTokenService.cs. Compare AuthenticationSetup.cs with core/auth/guards.ts. Finally trace features/users/list.ts through UsersController.cs and UserService.Protect.

### Questions to rehearse

1. **What is a hash?** A one-way representation used for verification. BCrypt stores its salt and cost in the encoded result.
2. **Why do equal passwords produce different strings?** Each hash uses a random salt.
3. **What does cost 11 mean?** It controls BCrypt work. Raising it by one approximately doubles the work.
4. **Why can the seed still use cost 10?** Verify reads the cost from the stored string.
5. **Why perform a dummy check?** It reduces the timing difference between an unknown address and a wrong password. The two branches still have different database work.
6. **What is inside a JWT?** A header, a claims payload and a signature. Claims are readable. Passwords stay out of the payload.
7. **What identifies the actor?** The validated sub claim supplies the numeric ID.
8. **What distinguishes 401 from 403?** A missing or invalid session gets 401. An authenticated user lacking a required role gets 403. Login separately signals a correctly authenticated inactive account with 403.
9. **Why check the database on each request?** An unexpired token can outlive an activation or role change.
10. **What breaks if the API role attributes are removed?** A caller could bypass the navigation menu and invoke a privileged endpoint directly.
11. **Why can a planner list field staff?** Assignment requires a limited list of active workers. Full account management remains administrator-only.
12. **Why lock administrator rows?** Two simultaneous demotions must see a consistent set of remaining administrators.
13. **How is duplicate email handled?** The unique constraint wins races. The service translates error 1062 into a 409 and an email field message.
14. **Can logout invalidate a stolen token?** Local logout clears the session. A copied token may remain usable until expiry or account invalidation.
15. **Where is the password hash excluded?** Credentials is an internal query model. UserDto contains only account metadata.

### Five small live changes

1. Change the expiry in development, sign in again and compare expiresAt.
2. Change the expired-session message on the login page.
3. Add a last-login column to the staff table using the existing DTO.
4. Raise the minimum password length in both UserService.Hash and shared/page.ts, then try a shorter password.
5. Adjust the staff page size and verify totalCount remains the same.

## M2 · Customers and sites

### One-minute explanation

A customer represents a business. A site represents a place where work happens. One customer can have many sites and each job refers to one site. The site editor gets customer options from a small lookup endpoint. Clicking the map fills two numeric fields, while typing coordinates moves the marker. The API checks the customer and the coordinate limits. A customer name must be unique across the directory. A site name must be unique only within its customer. Lists ask the server for a slice of the matching records. Before deleting, the service counts dependent rows and explains what still refers to the record. Foreign keys preserve the relationship if another request changes it meanwhile.

### File walkthrough

Start at features/customers/detail.ts and its Add site link. Read features/sites/editor.ts and shared/map/map.component.ts. Follow core/api/sites.api.ts into Modules/Customers/SitesController.cs, DirectoryService.cs and DirectoryRepository.cs. Open database/schema.sql alongside the two delete methods.

### Questions to rehearse

1. **Why separate customers and sites?** A chain can have several branches with different addresses while sharing a billing contact.
2. **What is a foreign key?** A database rule that requires a referenced row to exist.
3. **Can two customers use “Main Office”?** Yes. The site key combines customer ID with site name.
4. **Where does siteCount come from?** A correlated count of sites for the current customer.
5. **Why two list queries?** The count supplies pagination metadata. LIMIT and OFFSET fetch one page.
6. **What is the offset for page 3 at size 20?** Skip 40 matching rows.
7. **Why sort by ID after the chosen key?** Equal city or date values need predictable ordering across pages.
8. **Why a sort whitelist?** SQL identifiers are chosen from fixed fragments. A value parameter cannot select an arbitrary column name.
9. **Why escape percent and underscore?** LIKE otherwise interprets them as wildcard characters.
10. **Why debounce a search?** It groups rapid keystrokes into fewer requests. The view also ignores stale responses.
11. **Why allow zero coordinates?** Zero is valid at the equator or prime meridian. Missing values are checked separately.
12. **What happens on a map click?** Leaflet emits latitude and longitude. The form updates, then a marker signal changes.
13. **What breaks without the foreign key?** A site could be removed between a dependency check and a concurrent job insert, leaving an orphan.
14. **Why store optional blank values as NULL?** It provides a consistent representation for missing data.
15. **Which values are accepted?** Latitude is between −90 and 90, longitude between −180 and 180. Both endpoints are valid.

### Five small live changes

1. Change the customer search delay from 300 to 500 ms.
2. Add postal code to the site list.
3. Change the map height and demonstrate that the resize observer keeps the tiles aligned.
4. Display the site count beside the customer name.
5. Change the dependent-site deletion message, then try deleting seed customer 1.

## M3 · Dispatch, schedule and map

### One-minute explanation

A job connects a site to a local day and time window. Creating a job writes a Created history entry. Selecting a worker at creation adds a second entry for Assigned. Every change increments rowVersion. Suppose two planners load version 2. The first update locks the job and commits version 3. The second request still carries version 2, so it receives a conflict and reloads the real assignment. The day and week pages group jobs by person and date. The dashboard calculates counts directly in SQL. On the map, a recent point is selected for each open session. The office can select a worker to see the site of their current started job.

### File walkthrough

Open features/jobs/detail.ts and its dialog. Follow core/api/jobs.api.ts to Modules/Jobs/JobsController.cs and JobsService.Assign. Read JobsRepository.Get with the locking option, then Infrastructure/Jobs/JobTransitions.cs. Compare JobSql.OverduePredicate with the dashboard SQL. Finish at features/schedule/schedule.routes.ts and features/map/map.routes.ts.

### Questions to rehearse

1. **Why does a newly assigned job have two entries?** Creation and assignment are separate auditable events in the same transaction.
2. **What is optimistic concurrency?** The screen works without keeping a database lock open. The server checks the version when a change arrives.
3. **Why also use FOR UPDATE?** It prevents simultaneous writers from both accepting the same current version.
4. **What breaks if version checking is removed?** A stale screen can silently replace a newer assignment, even if writes execute sequentially.
5. **When does rowVersion change?** Each successful edit or status transition increments it.
6. **Can an assigned job return to Created?** Yes, through unassignment before it starts.
7. **Can a Started job be edited?** The office cannot edit or delete it. The assigned worker can complete or fail it.
8. **What is overdue?** An unfinished job whose local date has passed, or whose window ended earlier today.
9. **Why can the count of Started jobs exceed today’s starts?** In-progress work includes earlier dates.
10. **Why use the company clock?** Two viewers in different time zones need the same scheduling day.
11. **How do empty weekdays appear?** The service generates seven date keys and fills each from the worker’s grouped jobs.
12. **How are urgent jobs sorted?** A CASE expression assigns numerical ranks for priority ordering.
13. **Why use conditional counts?** MySQL can aggregate several metrics without transferring all job details to the browser.
14. **Which point wins if timestamps match?** The query orders by recorded_at descending and breaks ties with the largest ID.
15. **How are stale positions treated?** A marker becomes muted after 180 seconds and disappears after 30 minutes or when the duty session ends.

### Five small live changes

1. Show three dashboard rows instead of five per list.
2. Add failedToday to the dashboard as a tile linked to the selected date.
3. Display the active job’s start time in the map list.
4. Change StaleAfterSeconds for a local demo, restart the API and observe the marker.
5. Add a worker job count to each day card.

## M4 · Field operations and reports

### One-minute explanation

The field list contains today’s assigned visits and unfinished earlier work. Starting a job locks the worker and checks for an existing started visit. A report contains notes, at least one photo and a signature. The browser shrinks each photo, saves the complete payload in IndexedDB and submits it with one generated identifier. If the connection fails after the server commits, retrying the same identifier returns the existing report. The API checks ownership and image types, stores files under generated paths, and commits the report, file metadata and completion history together. Location is independent of job status. It requires an open shift, and leaving duty stops the phone watcher.

### File walkthrough

Open features/field/visits.ts, report.ts and services/outbox.service.ts. Follow core/api/field.api.ts to Modules/Field/FieldJobsController.cs and FieldService.Submit. Compare FieldRepository.cs with Infrastructure/Files/FileStorage.cs. For privacy, follow layout/field-shell through duty.service.ts, location.service.ts and LocationRetentionService.cs.

### Questions to rehearse

1. **Why include older jobs?** Otherwise a worker could lose access to an unfinished visit that blocks the next start.
2. **Why lock a worker as well as a job?** Two different jobs can otherwise both pass a check for no current job.
3. **Why require a failure reason?** It explains the terminal outcome and appears in the history.
4. **Why multipart?** It transports text fields and several binary files together.
5. **Why resize photos?** A 1600-pixel longest edge and JPEG quality 0.8 reduce transfer and storage costs.
6. **Why check magic bytes?** A filename and browser-supplied MIME type can be misleading. A header check still has limitations.
7. **Where are files protected?** The file query links a report to its job. The service verifies ownership before returning a stream.
8. **What does idempotent mean here?** Repeating a successful submission with its original UUID has the same stored outcome.
9. **What breaks if a retry creates a new UUID?** The server sees a different report on an already completed visit and returns a conflict.
10. **Why IndexedDB?** It can persist binary blobs with structured metadata across normal page reloads.
11. **What happens on a permanent rejection?** The item remains available with an explanation and edit or discard controls.
12. **Can SQL rollback undo a disk write?** No. The service explicitly removes newly written files when the operation fails.
13. **How does the server know who is reporting location?** It uses the authenticated user ID, then looks for that person’s open session.
14. **What happens if the phone loses coverage?** A missed location ping is dropped. A report remains queued until it can be delivered.
15. **What limits long-term tracking?** The user can end duty, stale shifts expire, the office gets only recent positions, and the daily worker deletes old pings in batches.

### Five small live changes

1. Change the report notes counter or add remaining characters under the textarea.
2. Reduce JPEG quality for a test and compare the resulting sizeBytes.
3. Add the visit date to the outbox rejection message.
4. Change the location interval in app-config.ts and update the consent text to match.
5. Insert one old test point into a disposable database and verify that the first cleanup removes only expired data.
