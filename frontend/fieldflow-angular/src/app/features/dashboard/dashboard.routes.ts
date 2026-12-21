import { Component, inject, signal } from '@angular/core';
import { RouterLink, Routes } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, interval, map, switchMap } from 'rxjs';
import { DashboardApi } from '../../core/api/dashboard.api';
import { JobsApi } from '../../core/api/jobs.api';
import { ScheduleApi } from '../../core/api/schedule.api';
import { DashboardSummary, JobSummary, StaffDay } from '../../core/models';
import { INTERVALS } from '../../core/config/app-config';
import { formatDate, formatWindow } from '../../core/utils/date-utils';
import { Page } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { PriorityChipComponent } from '../../shared/components/status-chip.component';
@Component({
  imports: [RouterLink, MatButtonModule, StateComponent, StatCardComponent, PriorityChipComponent],
  template: ` <div class="ff-stack ff-page">
    <div class="ff-split">
      <div>
        <h1>Dashboard</h1>
        @if (summary(); as s) {
          <p class="ff-muted">{{ date(s.date) }} · {{ s.totalToday }} jobs scheduled today</p>
        }
      </div>
      <a mat-flat-button routerLink="/office/jobs/new">+ New job</a>
    </div>
    <ff-state [loading]="loading()" [error]="error()" (retry)="reload()">
      @if (summary(); as s) {
        <div class="ff-stack">
          <div class="ff-stats-grid">
            <ff-stat-card
              label="Completed today"
              icon="task_alt"
              tone="success"
              [value]="s.completedToday"
              link="/office/jobs"
              [queryParams]="{ dateFrom: s.date, dateTo: s.date, status: 'Completed' }"
            />
            <ff-stat-card
              label="In progress"
              icon="pending_actions"
              [value]="s.inProgress"
              link="/office/jobs"
              [queryParams]="{ status: 'Started' }"
            />
            <ff-stat-card
              label="Overdue"
              icon="schedule"
              tone="danger"
              [value]="s.overdue"
              link="/office/jobs"
              [queryParams]="{ overdue: true }"
            />
            <ff-stat-card
              label="Unassigned"
              icon="person_add"
              tone="warning"
              [value]="s.unassigned"
              link="/office/jobs"
              [queryParams]="{ unassigned: true, dateFrom: s.date }"
            />
          </div>
          <div class="ff-columns">
            @for (group of groups(); track group.title) {
              <section class="ff-card">
                <div class="ff-split">
                  <h2>{{ group.title }}</h2>
                  <a routerLink="/office/jobs" [queryParams]="group.query">View all</a>
                </div>
                @for (j of group.jobs; track j.id) {
                  <a class="ff-entry" [routerLink]="['/office/jobs', j.id]"
                    ><div class="ff-split">
                      <strong>{{ j.title }}</strong
                      ><ff-priority-chip [priority]="j.priority" />
                    </div>
                    <p class="ff-muted">
                      {{ j.siteName }} · {{ j.jobDate === s.date ? 'Today' : j.jobDate }}
                    </p>
                    <p class="ff-muted">
                      {{ time(j.windowStart, j.windowEnd) }} · {{ j.assignedUserName || 'Unassigned' }}
                    </p></a
                  >
                } @empty {
                  <p class="ff-muted">No jobs in this list</p>
                }
              </section>
            }
          </div>
          <section class="ff-card ff-stack">
            <div class="ff-split">
              <h2>Staff on duty ({{ s.staffOnDuty }})</h2>
              <a routerLink="/office/map">Open live map</a>
            </div>
            <div class="ff-inline">
              @for (w of workers(); track w.userId) {
                <span class="ff-chip ff-status-completed">● {{ w.fullName }}</span>
              } @empty {
                <p class="ff-muted">Nobody is on duty right now</p>
              }
            </div>
          </section>
        </div>
      }
    </ff-state>
  </div>`,
})
class DashboardPage extends Page {
  api = inject(DashboardApi);
  jobs = inject(JobsApi);
  schedule = inject(ScheduleApi);
  summary = signal<DashboardSummary | null>(null);
  groups = signal<{ title: string; jobs: JobSummary[]; query: Record<string, boolean | string> }[]>([]);
  workers = signal<StaffDay[]>([]);
  date = formatDate;
  time = formatWindow;
  constructor() {
    super();
    this.reload();
    interval(INTERVALS.dashboardPollMs)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.reload(true));
  }
  reload(quiet = false) {
    this.load(
      this.api
        .summary()
        .pipe(
          switchMap((s) =>
            forkJoin({
              day: this.schedule.day(s.date),
              late: this.jobs.list({ overdue: true, pageSize: 5 }),
              free: this.jobs.list({ unassigned: true, dateFrom: s.date, pageSize: 5 }),
            }).pipe(map((r) => ({ s, r }))),
          ),
        ),
      ({ s, r }) => {
        this.summary.set(s);
        this.groups.set([
          { title: 'Overdue', jobs: r.late.items, query: { overdue: true } },
          { title: 'Unassigned', jobs: r.free.items, query: { unassigned: true, dateFrom: s.date } },
        ]);
        this.workers.set(r.day.staff.filter((w) => w.isOnDuty));
      },
      quiet,
    );
  }
}
export const DASHBOARD_ROUTES: Routes = [{ path: '', component: DashboardPage }];
