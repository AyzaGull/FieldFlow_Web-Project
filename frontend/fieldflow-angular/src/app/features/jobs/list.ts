import { Component, inject, signal } from '@angular/core';
import { fieldError } from '../../core/forms/form-errors';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime } from 'rxjs';
import { Page } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import { StatusChipComponent, PriorityChipComponent } from '../../shared/components/status-chip.component';
import * as M from '../../core/models';
import { UsersApi } from '../../core/api/users.api';
import { JobsApi } from '../../core/api/jobs.api';
@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    StateComponent,
    MatTableModule,
    MatPaginatorModule,
    PriorityChipComponent,
    StatusChipComponent,
  ],
  templateUrl: './list.html',
})
export class JobListPage extends Page {
  api = inject(JobsApi);
  fb = inject(FormBuilder).nonNullable;
  statuses = M.JOB_STATUSES;
  priorities = M.JOB_PRIORITIES;
  staff = signal<M.FieldStaffOption[]>([]);
  params = this.route.snapshot.queryParamMap;
  columns = ['Job', 'Date', 'Staff', 'Status', 'Priority', 'Actions'];
  rows = signal<M.JobSummary[]>([]);
  total = signal(0);
  page = 1;
  size = 20;
  describe = fieldError;
  form = this.fb.group({
    search: [''],
    dateFrom: [this.params.get('dateFrom') || ''],
    dateTo: [this.params.get('dateTo') || ''],
    status: this.fb.control<M.JobStatus | null>(this.params.get('status') as M.JobStatus | null),
    priority: this.fb.control<M.JobPriority | null>(null),
    assignedUserId: this.fb.control<number | null>(null),
    unassigned: [this.params.get('unassigned') === 'true'],
    overdue: [this.params.get('overdue') === 'true'],
    sort: this.fb.control<M.JobListQuery['sort']>('jobDate'),
  });
  constructor() {
    super();
    this.load(inject(UsersApi).fieldStaff(), (v) => {
      this.staff.set(v);
      this.reload();
    });
    this.form.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.page = 1;
      this.reload();
    });
  }
  clear() {
    this.form.reset({ dateFrom: '', dateTo: '', status: null, unassigned: false, overdue: false });
  }
  reload() {
    const q = this.form.getRawValue();
    this.load(this.api.list({ ...q, page: this.page, pageSize: this.size } as M.JobListQuery), (v) => {
      if (!v.items.length && this.page > 1) {
        this.page--;
        this.reload();
        return;
      }
      this.rows.set(v.items);
      this.total.set(v.totalCount);
    });
  }
  open(id: number) {
    this.router.navigate(['/office/jobs', id]);
  }
  async remove(r: M.JobSummary) {
    if (
      await this.confirm.ask({ title: 'Delete job?', message: r.title, danger: true, confirmText: 'Delete' })
    )
      this.save(this.api.remove(r.id), () => this.reload(), undefined, 'Record deleted');
  }
}
