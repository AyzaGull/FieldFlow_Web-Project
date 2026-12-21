import { Component, inject, signal } from '@angular/core';
import { fieldError } from '../../core/forms/form-errors';
import { FormBuilder, ReactiveFormsModule, Validators as V } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { Page, InputComponent } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import * as M from '../../core/models';
import { UsersApi } from '../../core/api/users.api';
import { SitesApi } from '../../core/api/sites.api';
import { CustomersApi } from '../../core/api/customers.api';
import { JobsApi } from '../../core/api/jobs.api';
import { SystemApi } from '../../core/api/system.api';
@Component({
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, StateComponent, InputComponent],
  templateUrl: './editor.html',
})
export class JobEditorPage extends Page {
  api = inject(JobsApi);
  fb = inject(FormBuilder).nonNullable;
  describe = fieldError;
  customers = signal<M.CustomerLookup[]>([]);
  sites = signal<M.SiteLookup[]>([]);
  staff = signal<M.FieldStaffOption[]>([]);
  owner = signal<string | null>(null);
  priorities = M.JOB_PRIORITIES;
  directory = inject(CustomersApi);
  locations = inject(SitesApi);
  users = inject(UsersApi);
  system = inject(SystemApi);
  version = 0;
  constructor() {
    super();
    this.form.controls.customerId.valueChanges.pipe(takeUntilDestroyed()).subscribe((id) => {
      this.form.controls.siteId.reset(0);
      this.sites.set([]);
      if (id) this.fetchSites(id);
    });
  }
  fetchSites(id: number) {
    this.locations.lookup(id).subscribe({
      next: (v) => {
        if (this.form.controls.customerId.value === id) this.sites.set(v);
      },
      error: (e) => this.notify.error(e),
    });
  }
  form = this.fb.group({
    title: ['', [V.required, V.maxLength(150)]],
    customerId: [0, V.min(1)],
    siteId: [0, V.min(1)],
    jobDate: ['', V.required],
    windowStart: ['09:00', V.required],
    windowEnd: ['10:00', V.required],
    priority: this.fb.control<M.JobPriority>('Normal'),
    assignedUserId: this.fb.control<number | null>(null),
    description: this.fb.control<string | null>(null, V.maxLength(2000)),
  });
  ngOnInit() {
    this.reload();
  }
  reload() {
    this.load(
      forkJoin({
        customers: this.directory.lookup(),
        staff: this.users.fieldStaff(),
        meta: this.system.meta(),
        job: this.id ? this.api.get(this.id) : of(null),
      }),
      (r) => {
        this.customers.set(r.customers);
        this.staff.set(r.staff);
        if (r.job) {
          this.version = r.job.rowVersion;
          this.owner.set(r.job.assignedUserName);
          this.form.patchValue(r.job, { emitEvent: false });
          this.fetchSites(r.job.customerId);
        } else this.form.patchValue({ jobDate: r.meta.today });
      },
    );
  }
  submit() {
    const { customerId, assignedUserId, ...v } = this.form.getRawValue();
    if (v.windowEnd <= v.windowStart) {
      this.form.controls.windowEnd.setErrors({ server: 'End must be after start.' });
      this.form.markAllAsTouched();
      return;
    }
    this.form.controls.windowEnd.updateValueAndValidity();
    const request = this.id
      ? this.api.update(this.id, { ...v, rowVersion: this.version })
      : this.api.create({ ...v, assignedUserId });
    this.save(request, (r) => this.router.navigate(['/office/jobs', r.id]), this.form);
  }
}
