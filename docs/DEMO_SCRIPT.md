# Five-minute demonstration

Prepare a fresh local seed, working API, Angular and two browser profiles. Sign in as admin in profile A and Ayesha in B. Use two tabs in A. Keep B at 390 × 844, allow geolocation and keep the app visible. Job 2 starts in progress, so finish it before attempting another start as Ayesha.

| Time | Demonstration | Evidence |
| --- | --- | --- |
| 0:00–0:35 | Show the dashboard and click Overdue. Open Staff and show the inactive account. | Counts link to filtered jobs. Administrator has staff controls. |
| 0:35–1:10 | Search Customers for green. Open the customer, then one site. Click its map and cancel. | The coordinates change without a database write. |
| 1:10–1:50 | Open Schedule, show the unassigned area and all seven week columns. Open job 5 in both office tabs. | Both tabs initially display Bilal. |
| 1:50–2:25 | Reassign to Ayesha in tab one. Attempt Sara in tab two, then reload. | The second request returns 409. History has only one new assignment. |
| 2:25–3:00 | Show the privacy notice in B and accept it. Open Live map in A, select Ayesha and show her current site. | A recent marker appears when GPS is available. Only the latest point is visible. |
| 3:00–4:15 | Open job 2 in B. Enter notes, attach a small photo, and draw a test signature. Set DevTools Network to Offline. Submit, show Waiting to send, reconnect and wait for success. | The stored report survives the interruption. The server writes one completion. |
| 4:15–5:00 | In A open job 2 and show the timeline and both images. In B go off duty. Refresh the map and show Swagger. | The marker disappears. The report remains available to office users. |

If GPS is denied, demonstrate the consent handling and use a recent seeded position. If a tile fails to load, use the staff list and coordinates. If the network cannot be restored, leave the queued report intact and use job 1 for the saved image example.
