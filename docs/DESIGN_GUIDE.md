# FieldFlow — Design Guide (v1.0, FROZEN)

One visual language for the whole app. The teacher marks "one set of colours, one button style, one way of showing status".
**Use the tokens and shared components; never hard-code a colour, never invent a new chip/button style.**
Source of truth in code: `src/styles/_tokens.scss`, `src/styles/_components.scss`, `src/styles.scss` (Material theme), `src/app/shared/components/*`.

## 1. Principles
1. **Calm, professional, high-contrast.** Dark navy navigation, white cards on a light grey page, one blue accent.
2. **Status is never colour alone** — always colour + icon + text (colour-blind safe).
3. **Every data screen has three states**: loading, empty, failed (`<ff-state>`).
4. **Office = dense and desktop-first; Field = big and thumb-first.**
5. Plain language in all UI text ("Couldn't load jobs", not "Error 500").

## 2. Colours (CSS variables)
| Token | Value | Use |
|---|---|---|
| `--ff-primary` | `#005cbb` | primary buttons, links, active nav, focus |
| `--ff-nav-bg` | `#0f2a4a` | sidebar, field top bar |
| `--ff-bg` | `#f4f6fa` | page background |
| `--ff-surface` | `#ffffff` | cards, tables, dialogs |
| `--ff-border` / `--ff-border-strong` | `#dde2ea` / `#b9c2d0` | outlines |
| `--ff-text` / `--ff-text-muted` | `#1b1f27` / `#5b6472` | body / secondary text (≥ 4.5:1 on white) |
| `--ff-danger` | `#b3261e` | destructive actions, errors |
| `--ff-success` | `#1b6b3a` | success |

**Job status (one way, everywhere):** use `<ff-status-chip [status]="…">`.
| Status | Colour (text on tint) | Icon |
|---|---|---|
| Created | grey `#4a5563` on `#eceff3` | fiber_new |
| Assigned | blue `#00479a` on `#e3edfb` | person |
| Started | amber `#7a4f00` on `#fff1d6` | play_circle |
| Completed | green `#1b6b3a` on `#def4e5` | check_circle |
| Failed | red `#a4262c` on `#fde6e7` | cancel |

**Priority:** `<ff-priority-chip [priority]="…">` — Low grey, Normal slate-blue, High orange, Urgent red (icons arrow_downward / drag_handle / arrow_upward / priority_high).
**Overdue** is shown as extra red text "Overdue" next to the status chip (class `ff-overdue-flag`), not as a status.
**Map markers:** staff = `primary` blue (grey `muted` when stale), site = `warning`, current job site = `success`.

## 3. Typography
Font **Inter Variable** (bundled), fallback system-ui. Base 16 px (field screens 17 px). Page title `h1` 26 px/650 weight (`<ff-page-header>`); card title 17 px/650; body 16; small/meta 13–14 px muted. Numbers on dashboard cards 32 px/700. Never go below 13 px; never use light grey text below 4.5:1.

## 4. Spacing, shape, elevation
8 px grid (use multiples of 8; 4 px for tight gaps). Cards: radius 12 px, 1 px border, 20 px padding, `--ff-shadow-sm`. Page padding 24 px desktop / 16 px mobile. Max content width 1200 px (office).

## 5. Components and how to use them

| Need | Use | Notes |
|---|---|---|
| Page title row | `<ff-page-header title subtitle backLink>` + action buttons projected inside | one per page |
| Loading / empty / error | `<ff-state [loading] [error] [empty] emptyTitle emptyMessage (retry)>` | **mandatory** around every data view; spinner text "Loading…"; the error state has *Try again* |
| Primary action | `<button mat-flat-button>` (one per screen/dialog) | blue |
| Secondary action | `mat-stroked-button` | |
| Tertiary / cancel | `mat-button` | |
| Destructive | `mat-flat-button class="ff-danger"` (or `ff-danger-text` for a text button) | **always** preceded by `ConfirmService.ask({ danger: true })` |
| Icon-only | `mat-icon-button` with `aria-label` | office only; on field screens prefer labelled buttons |
| Text inputs | `<mat-form-field appearance="outline">` with `<mat-label>`, `<mat-error>{{ fieldError(ctrl) }}</mat-error>` | labels always visible; required fields end the label with `*` via Validators.required |
| Form layout | `class="ff-form-grid"` (1 col phone, 2 col ≥720 px), `ff-span-2` for full-width fields, `ff-form-actions` for the button row (Cancel left of Save, right aligned) | |
| Tables (office) | `mat-table` inside `<div class="ff-table-wrap">`, row click opens detail, `mat-paginator` for paged lists, status as chip | scroll horizontally on small screens |
| Cards on phones | `class="ff-job-card"` list instead of tables | |
| Dashboard tiles | `<ff-stat-card label value icon tone link>` in `.ff-stats-grid` | tone: primary/success/warning/danger/muted |
| Success feedback | `NotificationService.success('Customer saved')` | every successful save/delete/assign |
| Error feedback | field errors under the field (`applyServerErrors`); other errors `NotificationService.error(e)` | |
| Confirmation | `ConfirmService.ask({ title, message, confirmText, danger })` returns `Promise<boolean>` | titles are questions: "Delete Indus Textiles?"; message says what will happen |
| Map | `<ff-map>` | OSM tiles, attribution visible |
| Private images | `<img [src]="file.url \| ffAuthImage \| async">` | |

**Button wording:** verbs ("Save customer", "Assign job", "Start job"), not "OK/Submit". Destructive confirm button repeats the verb ("Delete").

## 6. Navigation
* **Office**: left sidebar (navy), items Dashboard · Schedule · Jobs · Live map · Customers · Sites · Staff (admin only); top bar with the user menu (My profile, Log out). Under 960 px the sidebar becomes a slide-over drawer.
* **Field**: top bar (brand, user), **bottom navigation** (My jobs · Profile · Log out) — 64 px tall, within thumb reach. Module 4 adds the duty toggle and the offline banner to the top bar. Primary action buttons are full width (`ff-big-button`, 56 px) at the bottom of the content.
* Breadcrumb-style back link via `<ff-page-header backLink>` on detail/edit pages.

## 7. Responsive rules
* Breakpoints: phone < 600, tablet 600–959, desktop ≥ 960 (Material `BreakpointObserver`).
* Office pages must not break at 360 px (tables scroll) but are optimised for ≥ 1024 px.
* Field pages: single column, max width 640 px centred, tap targets ≥ 48 px (buttons 56 px), font ≥ 16 px (prevents iOS zoom on focus), no hover-only interactions, no horizontal scrolling, one-handed: navigation and primary actions in the lower half.
* Wrap field pages in the `ff-field` class (the `FieldShell` already does).

## 8. States
* **Loading**: `ff-state loading` (spinner + text). For buttons that save: disable and show a small spinner/"Saving…"; never allow double-submit.
* **Empty**: icon + title + one sentence + the action that fixes it ("No sites yet — Add the first site").
* **Failed**: message from `ApiException.message`, "Try again" button, reference (`traceId`) in small text. Offline: "You appear to be offline".
* **Success**: green snackbar top, 3.5 s.
* **Validation**: red helper text under the field; first invalid field focused on submit; server errors mapped to fields.
* **Confirm**: centred dialog 420 px max, focus on the safe/primary button.

## 9. Accessibility checklist (the teacher asks for "readable without strain")
Contrast ≥ 4.5:1; visible focus ring (3 px light blue, already global); every input has a label; icon buttons have `aria-label`; status never colour-only; `role="status"/"alert"` on the state component; honour `prefers-reduced-motion` (global); no text smaller than 13 px.

## 10. What a module may add
Feature-specific layout CSS inside the component's own `styles`, using the tokens. New shared look (a new chip colour, a new button variant) → **not allowed**; request it in the module report instead.
