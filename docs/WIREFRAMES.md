# FieldFlow — Screen list and wireframes

Wireframes are sketches of the *main* screens (layout, content, states) — not pixel-perfect designs. The real look comes from DESIGN_GUIDE.md.
Images are in `docs/diagrams/` (PNG + SVG).

## Screen list (one-line purpose each)
| # | Screen | Route | Role | Module | Purpose |
|---|---|---|---|---|---|
| 1 | Login | `/login` | all | 1 | sign in; server sends each role to its landing page |
| 2 | My profile | `/office/profile`, `/field/profile` | all | 1 | edit own name/phone, change password |
| 3 | Staff list | `/office/staff` | Admin | 1 | search/filter staff, activate/deactivate |
| 4 | Staff form | `/office/staff/new`, `/office/staff/:id/edit` | Admin | 1 | create/edit a user, reset password |
| 5 | Customer list | `/office/customers` | office | 2 | search, page, open or add customers |
| 6 | Customer detail / form | `/office/customers/:id`, `/new`, `/:id/edit` | office | 2 | contact details + that customer's sites |
| 7 | Site list | `/office/sites` | office | 2 | filter by customer/city, see all sites |
| 8 | Site form | `/office/sites/new`, `/:id/edit` | office | 2 | address + click-on-map coordinates |
| 9 | Dashboard | `/office/dashboard` | office | 3 | completed today · in progress · overdue · unassigned |
| 10 | Schedule — day | `/office/schedule/day` | office | 3 | who is doing what today; unassigned highlighted with Assign |
| 11 | Schedule — week | `/office/schedule/week` | office | 3 | 7-day grid per person + unassigned row |
| 12 | Job list | `/office/jobs` | office | 3 | filter by date range/status/person; overdue, unassigned |
| 13 | Job form | `/office/jobs/new`, `/:id/edit` | office | 3 | create/edit a job with date + time window, optional assignee |
| 14 | Job detail | `/office/jobs/:id` | office | 3 | details, assign/re-assign/unassign, status history, submitted report |
| 15 | Live map | `/office/map` | office | 3 | where on-duty staff are and which job each is on |
| 16 | My jobs (today) | `/field/jobs` | field | 4 | today's jobs in working order + duty toggle + offline queue |
| 17 | Job detail (field) | `/field/jobs/:id` | field | 4 | site, contact, instructions; Start / Complete / Fail |
| 18 | Job report | `/field/jobs/:id/report` | field | 4 | notes, photos, signature → submit (queued if offline) |
| 19 | Fail dialog | (dialog on 17) | field | 4 | require a reason, confirm |

## 1. Office dashboard — `diagrams/wireframe-office-dashboard.png`
![dashboard](diagrams/wireframe-office-dashboard.png)

## 2. Day schedule with unassigned jobs — `diagrams/wireframe-office-day-schedule.png`
![day](diagrams/wireframe-office-day-schedule.png)

## 3. Live map — `diagrams/wireframe-office-live-map.png`
![map](diagrams/wireframe-office-live-map.png)

## 4. Job form (with a server-side field error) — `diagrams/wireframe-office-job-form.png`
![jobform](diagrams/wireframe-office-job-form.png)

## 5–7. Field app on a phone: job list · job detail · report — `diagrams/wireframe-field-phones.png`
![field](diagrams/wireframe-field-phones.png)
