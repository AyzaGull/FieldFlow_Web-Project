# FieldFlow — Job Status Flow (v1.0, FROZEN)

Diagram: `docs/diagrams/job-state.png` (source `job-state.dot`).

```
              assign                start                 complete (+report)
 (new) ──► Created ──────► Assigned ───────► Started ─────────────────► Completed   (terminal)
              ▲  ▲            │  │   ▲          │
              │  └── unassign ┘  │   └ reassign ┘ (Assigned → Assigned)
              │                  │ fail                │ fail
              │                  ▼                     ▼
              │               Failed  ◄────────────────┘                      Failed (terminal, reason required)
```

## 1. Allowed transitions (the ONLY ones)

| From → To | Meaning | Who may do it | API | Extra rules |
|---|---|---|---|---|
| *(none)* → Created | planner creates a job | Planner, Administrator | `POST /api/jobs` | history row `null → Created` |
| *(none)* → Assigned | created with an assignee | Planner, Administrator | `POST /api/jobs` (`assignedUserId`) | two history rows |
| Created → Assigned | assign | Planner, Administrator | `POST /api/jobs/{id}/assign` | assignee = active FieldStaff; `rowVersion` must match |
| Assigned → Assigned | **re-assign** to someone else | Planner, Administrator | `POST /api/jobs/{id}/assign` | assignee must differ; note "Reassigned from X to Y" |
| Assigned → Created | unassign | Planner, Administrator | `POST /api/jobs/{id}/unassign` | clears the assignee |
| Assigned → Started | begin work | **the assigned FieldStaff** | `POST /api/field/jobs/{id}/start` | job date ≤ today; no other Started job for this person |
| Started → Completed | finish | **the assigned FieldStaff** | `POST /api/field/jobs/{id}/complete` | the report (notes + ≥1 photo + signature) is saved in the same transaction |
| Assigned → Failed | cannot start (e.g. no access) | **the assigned FieldStaff** | `POST /api/field/jobs/{id}/fail` | `reason` required |
| Started → Failed | could not finish | **the assigned FieldStaff** | `POST /api/field/jobs/{id}/fail` | `reason` required |

Everything else is rejected with **409 `INVALID_STATUS_TRANSITION`**, for example:
* Completed → Started ("A completed job cannot be started again")
* Created → Started (an **unassigned job cannot be started**)
* Failed → anything; Completed → anything (terminal)
* Started → Assigned/Created (once started, a planner cannot pull the job back)
* Created → Completed / Created → Failed

## 2. Other rules
* **Ownership**: a field employee can only move a job whose `assigned_user_id` is theirs → otherwise **403 `FORBIDDEN`**.
* **Reason**: moving to Failed without a non-empty reason → 400 `VALIDATION_ERROR` (`fieldErrors.reason`); the database also has `CHECK (status <> 'Failed' OR failure_reason IS NOT NULL)`.
* **Editing**: title/date/site/window/priority can be edited, and the job deleted, only while `Created` or `Assigned`.
* **History**: every transition — including re-assignment, creation and failure — appends exactly one row to `job_status_history` (old, new, who, when, assignee after, note) in the **same transaction** as the change. History is never updated or deleted.
* **Overdue** is *not* a status. It is a computed condition (see API_CONTRACTS §10).
* Who is "the user who changed it" for each row: the planner for create/assign/unassign, the field employee for start/complete/fail.

## 3. Where it is enforced (defence in depth)
1. `Common/JobStatusRules.cs` — the transition table (single source in C#).
2. `Infrastructure/Jobs/JobTransitions.ApplyAsync` — locks the row, checks ownership, `rowVersion`, `JobStatusRules.IsAllowed`, reason and assignee validity, updates the job, writes history. **Every status change in the system goes through it.** Modules 3 and 4 call it; nobody writes `UPDATE jobs SET status` anywhere else.
3. MySQL CHECK constraints (assignee ⇔ status, failure reason, status list).
4. Angular `NEXT_STATUSES` (core/models/jobs.ts) *only hides buttons*; the server never trusts it.

## 4. Test matrix (used by Module 3/4 testing and by the integrator)
| Case | Expected |
|---|---|
| field user starts a Completed job | 409 `INVALID_STATUS_TRANSITION` |
| field user starts a `Created` job | 409 `INVALID_STATUS_TRANSITION` |
| field user B starts field user A's Assigned job | 403 `FORBIDDEN` |
| fail without reason | 400 `VALIDATION_ERROR` `fieldErrors.reason` |
| planner assigns to an inactive user / a Planner user | 400 `fieldErrors.assignedUserId` |
| two assigns with the same `rowVersion` | first 200, second 409 `CONCURRENCY_CONFLICT` |
| planner edits a Started job | 409 `BUSINESS_RULE_VIOLATION` |
| complete a job that is only Assigned | 409 `INVALID_STATUS_TRANSITION` |
| complete twice with the same `clientSubmissionId` | 200 both times, one report, one history row |
| every successful change | exactly one new `job_status_history` row |
