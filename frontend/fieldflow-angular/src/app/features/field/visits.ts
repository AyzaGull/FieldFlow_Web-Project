import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Page } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import { MapComponent } from '../../shared/map/map.component';
import { StatusChipComponent, PriorityChipComponent } from '../../shared/components/status-chip.component';
import { FieldApi } from '../../core/api/field.api';
import { SystemApi } from '../../core/api/system.api';
import { JobDetail, JobSummary } from '../../core/models';
import { formatDate, formatWindow } from '../../core/utils/date-utils';
import { OutboxService } from './services/outbox.service';
@Component({
  host: { '(window:online)': 'reload()' },
  imports: [RouterLink, MatButtonModule, StateComponent, StatusChipComponent, PriorityChipComponent],
  template: ` <div class="ff-split">
      <h1>My jobs</h1>
      <button mat-stroked-button (click)="reload()">Refresh</button>
    </div>
    <p class="ff-muted">{{ box.today ? date(box.today) : '' }}</p>
    <ff-state
      [loading]="loading()"
      [error]="error()"
      (retry)="reload()"
      [empty]="!jobs().length"
      emptyTitle="No jobs for today — enjoy the quiet"
    >
      <div class="ff-stack">
        @for (j of jobs(); track j.id) {
          <a class="ff-job-card" [routerLink]="[j.id]">
            <div class="ff-stack">
              <strong>{{ time(j.windowStart, j.windowEnd) }}</strong>
              @if (j.jobDate < box.today) {
                <span class="ff-note">From {{ date(j.jobDate) }}</span>
              }
              <div>
                <h2>{{ j.title }}</h2>
                <p class="ff-muted">{{ j.customerName }} · {{ j.siteName }}</p>
              </div>
              <div class="ff-inline">
                <ff-status-chip [status]="j.status" /><ff-priority-chip [priority]="j.priority" />
              </div>
              @if (box.pending(j.id)) {
                <strong class="ff-note">Waiting to send</strong>
              }
            </div></a
          >
        }
      </div></ff-state
    >`,
})
export class MyJobsPage extends Page {
  api = inject(FieldApi);
  system = inject(SystemApi);
  box = inject(OutboxService);
  jobs = signal<JobSummary[]>([]);
  date = formatDate;
  time = formatWindow;
  constructor() {
    super();
    this.box.sent.pipe(takeUntilDestroyed()).subscribe(() => this.reload());
    this.reload();
  }
  reload() {
    if (!navigator.onLine) {
      this.jobs.set(this.box.cached.length ? this.box.cached : this.box.items().map((i) => i.job));
      return;
    }
    this.load(forkJoin({ jobs: this.api.myJobs(), meta: this.system.meta() }), (r) => {
      this.box.today = r.meta.today;
      this.box.cached = r.jobs;
      this.jobs.set(r.jobs);
    });
  }
}
@Component({
  imports: [
    RouterLink,
    MatButtonModule,
    StateComponent,
    MapComponent,
    StatusChipComponent,
    PriorityChipComponent,
    ReactiveFormsModule,
  ],
  template: ` <a routerLink="/field/jobs">← My jobs</a>
    <ff-state [loading]="loading()" [error]="error()" (retry)="reload()">
      @if (job(); as j) {
        <div class="ff-stack">
          <h1>{{ j.title }}</h1>
          <div class="ff-inline">
            <ff-status-chip [status]="j.status" /><ff-priority-chip [priority]="j.priority" />
          </div>
          <strong>{{ date(j.jobDate) }} · {{ time(j.windowStart, j.windowEnd) }}</strong>
          <section class="ff-card ff-stack">
            <h2>{{ j.customerName }}</h2>
            <p>{{ j.siteName }} · {{ j.siteAddress }}</p>
            @if (j.siteContactPhone) {
              <a [href]="'tel:' + j.siteContactPhone"
                >Call site · {{ j.siteContactName || j.siteContactPhone }}</a
              >
            }
            @if (j.customerPhone) {
              <a [href]="'tel:' + j.customerPhone"
                >Call customer · {{ j.customerContactName || j.customerPhone }}</a
              >
            }
            <ff-map height="175px" [markers]="[{ id: j.id, lat: j.siteLatitude, lng: j.siteLongitude }]" />
            <a
              mat-stroked-button
              target="_blank"
              rel="noopener"
              [href]="
                'https://www.google.com/maps/dir/?api=1&destination=' + j.siteLatitude + ',' + j.siteLongitude
              "
              >Open in maps</a
            >
          </section>
          <h2>Instructions</h2>
          <p>{{ j.description || 'No additional instructions' }}</p>
          @if (j.accessNotes) {
            <p class="ff-note">Access · {{ j.accessNotes }}</p>
          }
          @if (j.failureReason) {
            <p>{{ j.failureReason }}</p>
          }
          @if (banner()) {
            <p role="alert">{{ banner() }}</p>
          }
          @if (box.pending(id)) {
            <p class="ff-note">Waiting to send</p>
          } @else {
            @if (j.status === 'Assigned') {
              <button mat-flat-button class="ff-main" [disabled]="saving()" (click)="start()">
                Start job
              </button>
            }
            @if (j.status === 'Started') {
              <a mat-flat-button class="ff-main" routerLink="report">Complete job &amp; write report</a>
            }
            @if (j.status === 'Started' || j.status === 'Assigned') {
              <button mat-button class="ff-danger-text" (click)="dialog.showModal()">
                Can't finish? Mark as failed
              </button>
            }
          }
        </div>
      }
    </ff-state>
    <dialog #dialog>
      <div class="ff-stack">
        <h2>Why couldn't you finish?</h2>
        <label>Reason<textarea rows="5" maxlength="500" [formControl]="reason"></textarea></label>
        <button mat-flat-button [disabled]="!reason.value.trim()" (click)="dialog.close(); fail()">
          Review failure</button
        ><button mat-button (click)="dialog.close()">Cancel</button>
      </div>
    </dialog>`,
})
export class VisitPage extends Page {
  api = inject(FieldApi);
  box = inject(OutboxService);
  job = signal<JobDetail | null>(null);
  time = formatWindow;
  date = formatDate;
  reason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(500)],
  });
  constructor() {
    super();
    this.box.sent.pipe(takeUntilDestroyed()).subscribe(() => this.reload());
    this.reload();
  }
  reload() {
    this.load(this.api.job(this.id), (v) => this.job.set(v));
  }
  start() {
    this.save(this.api.start(this.id), (v) => this.job.set(v), undefined, 'Job started');
  }
  async fail() {
    if (
      await this.confirm.ask({
        title: 'Mark job as failed?',
        message: this.reason.value,
        confirmText: 'Mark failed',
        danger: true,
      })
    )
      this.save(
        this.api.fail(this.id, { reason: this.reason.value }),
        (v) => this.job.set(v),
        undefined,
        'Failure recorded',
      );
  }
}
