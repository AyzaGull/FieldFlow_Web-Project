# Module ownership

| Module | API folder | Angular features | Data written |
| --- | --- | --- | --- |
| 1 | Modules/Auth | auth, users | users |
| 2 | Modules/Customers | customers, sites | customers, sites |
| 3 | Modules/Jobs | jobs, schedule, dashboard, map | jobs, job_status_history through the transition helper |
| 4 | Modules/Field | field, layout/field-shell | reports, files, duty, pings and job transitions |

The kernel owns contracts, error handling, common SQL, clock and transition rules. The detailed walkthrough for each area is in [VIVA_GUIDE.md](VIVA_GUIDE.md). The [team statement](CONTRIBUTION_STATEMENT.md) records the equal allocation.
