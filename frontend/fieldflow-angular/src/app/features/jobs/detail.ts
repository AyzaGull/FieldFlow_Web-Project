import { Component, inject, signal, viewChild, ElementRef } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { forkJoin, of, catchError, throwError } from 'rxjs';
import { Page } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import { StatusChipComponent, PriorityChipComponent } from '../../shared/components/status-chip.component';
import { MapComponent } from '../../shared/map/map.component';
import { AuthImagePipe } from '../../shared/pipes/auth-image.pipe';
import { JobsApi } from '../../core/api/jobs.api';
import { UsersApi } from '../../core/api/users.api';
import { JobDetail, JobHistoryEntry, JobReport, FieldStaffOption } from '../../core/models';
import { formatDateTime, formatDate, formatWindow } from '../../core/utils/date-utils';
@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    AsyncPipe,
    StateComponent,
    MapComponent,
    AuthImagePipe,
    StatusChipComponent,
    PriorityChipComponent,
  ],
  templateUrl: './detail.html',
  styles: `
    img {
      width: 100%;
      max-height: 290px;
      object-fit: contain;
      border-radius: var(--ff-radius-sm);
    }
    li {
      padding: 0 0 18px 12px;
      border-left: 2px solid var(--ff-border);
    }
    li::marker {
      color: var(--ff-primary);
    }
    ul {
      padding-left: 16px;
    }
  `,
})
export class JobDetailPage extends Page {
  api = inject(JobsApi);
  users = inject(UsersApi);
  job = signal<JobDetail | null>(null);
  history = signal<JobHistoryEntry[]>([]);
  report = signal<JobReport | null>(null);
  staff = signal<FieldStaffOption[]>([]);
  date = formatDate;
  time = formatWindow;
  stamp = formatDateTime;
  assignee = new FormControl<number | null>(null, Validators.required);
  dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  constructor() {
    super();
    this.reload(this.route.snapshot.queryParamMap.has('assign'));
  }
  reload(open = false) {
    this.load(
      forkJoin({
        job: this.api.get(this.id),
        staff: this.users.fieldStaff(),
        history: this.api.history(this.id),
        report: this.api
          .report(this.id)
          .pipe(catchError((e) => (e.isNotFound ? of(null) : throwError(() => e)))),
      }),
      (r) => {
        this.job.set(r.job);
        this.history.set(r.history);
        this.staff.set(r.staff);
        this.report.set(r.report);
        this.assignee.reset();
        if (open && r.job.status === 'Created') this.dialog().nativeElement.showModal();
      },
    );
  }
  assign() {
    const assignedUserId = this.assignee.value;
    if (!assignedUserId) return;
    this.dialog().nativeElement.close();
    this.save(
      this.api.assign(this.id, { assignedUserId, rowVersion: this.job()!.rowVersion }),
      () => this.reload(),
      undefined,
      'Job assigned',
    );
  }
  async remove(unassign: boolean) {
    if (
      !(await this.confirm.ask({
        title: unassign ? 'Unassign job?' : 'Delete job?',
        message: this.job()!.title,
        danger: true,
      }))
    )
      return;
    if (unassign)
      this.save(
        this.api.unassign(this.id, { rowVersion: this.job()!.rowVersion }),
        () => this.reload(),
        undefined,
        'Assignment removed',
      );
    else
      this.save(
        this.api.remove(this.id),
        () => this.router.navigateByUrl('/office/jobs'),
        undefined,
        'Job deleted',
      );
  }
}
