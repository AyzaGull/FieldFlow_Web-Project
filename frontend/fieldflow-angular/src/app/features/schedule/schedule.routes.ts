import { Component, inject, signal } from '@angular/core';
import { Routes, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Page } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { ScheduleApi } from '../../core/api/schedule.api';
import { SystemApi } from '../../core/api/system.api';
import { DaySchedule, WeekSchedule, JobSummary } from '../../core/models';
import { addDays, startOfWeek, formatDate } from '../../core/utils/date-utils';
@Component({
  imports: [RouterLink, MatButtonModule, StateComponent, StatusChipComponent],
  templateUrl: './schedule.html',
  styles: `
    .free {
      border-left: 5px solid var(--ff-status-started);
      background: var(--ff-status-started-bg);
    }
    .slot {
      display: grid;
      gap: 4px;
      padding: 12px;
      margin-top: 8px;
      background: var(--ff-surface);
      border-radius: var(--ff-radius-sm);
      text-decoration: none;
      border: 1px solid var(--ff-border);
    }
    .slot:hover {
      border-color: var(--ff-primary);
    }
    th,
    td {
      text-align: left;
      padding: 10px;
      min-width: 145px;
      vertical-align: top;
      border-bottom: 1px solid var(--ff-border);
    }
    th {
      position: sticky;
      left: 0;
      z-index: 1;
      background: var(--ff-surface);
    }
    table {
      border-collapse: collapse;
    }
    .ff-inline input {
      width: auto;
    }
  `,
})
class SchedulePage extends Page {
  api = inject(ScheduleApi);
  system = inject(SystemApi);
  week = this.route.snapshot.routeConfig?.path === 'week';
  day = signal<DaySchedule | null>(null);
  days = signal<WeekSchedule | null>(null);
  current = signal('');
  date = formatDate;
  add = addDays;
  rows = signal<{ name: string; id: number; cells: Record<string, JobSummary[]> }[]>([]);
  constructor() {
    super();
    this.today(this.route.snapshot.queryParamMap.get('date'));
  }
  today(initial: string | null = null) {
    this.load(this.system.meta(), (m) => this.reload(initial || m.today));
  }
  reload(value: string) {
    if (!value) return;
    this.current.set(value);
    if (this.week)
      this.load(this.api.week(startOfWeek(value)), (v) => {
        this.days.set(v);
        this.rows.set([
          { name: 'Unassigned', id: 0, cells: v.unassigned },
          ...v.staff.map((s) => ({ id: s.userId, name: s.fullName, cells: s.jobsByDate })),
        ]);
      });
    else this.load(this.api.day(value), (v) => this.day.set(v));
  }
}
export const SCHEDULE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'day' },
  { path: 'day', component: SchedulePage },
  { path: 'week', component: SchedulePage },
];
