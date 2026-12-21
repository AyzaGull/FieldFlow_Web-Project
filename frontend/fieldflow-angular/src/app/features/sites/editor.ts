import { Component, inject, signal } from '@angular/core';
import { fieldError } from '../../core/forms/form-errors';
import { FormBuilder, ReactiveFormsModule, Validators as V } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { Page, InputComponent } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import { MapComponent, MapMarker } from '../../shared/map/map.component';
import * as M from '../../core/models';
import { SitesApi } from '../../core/api/sites.api';
import { CustomersApi } from '../../core/api/customers.api';
@Component({
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, StateComponent, InputComponent, MapComponent],
  templateUrl: './editor.html',
})
export class SiteEditorPage extends Page {
  api = inject(SitesApi);
  fb = inject(FormBuilder).nonNullable;
  describe = fieldError;
  customers = signal<M.CustomerLookup[]>([]);
  directory = inject(CustomersApi);
  markers = signal<MapMarker[]>([]);
  constructor() {
    super();
    this.form.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((v) =>
        this.markers.set(
          v.latitude != null &&
            v.longitude != null &&
            Math.abs(v.latitude) <= 90 &&
            Math.abs(v.longitude) <= 180
            ? [{ id: 1, lat: v.latitude, lng: v.longitude }]
            : [],
        ),
      );
  }
  form = this.fb.group({
    customerId: [Number(this.route.snapshot.queryParamMap.get('customerId')) || 0, V.min(1)],
    name: ['', [V.required, V.maxLength(150)]],
    addressLine: ['', [V.required, V.maxLength(255)]],
    city: ['', [V.required, V.maxLength(100)]],
    postalCode: this.fb.control<string | null>(null, V.maxLength(20)),
    contactName: this.fb.control<string | null>(null, V.maxLength(100)),
    contactPhone: this.fb.control<string | null>(null, V.maxLength(30)),
    accessNotes: this.fb.control<string | null>(null, V.maxLength(500)),
    latitude: this.fb.control<number | null>(null, [V.required, V.min(-90), V.max(90)]),
    longitude: this.fb.control<number | null>(null, [V.required, V.min(-180), V.max(180)]),
  });
  ngOnInit() {
    this.reload();
  }
  reload() {
    this.load(
      forkJoin({ customers: this.directory.lookup(), site: this.id ? this.api.get(this.id) : of(null) }),
      (r) => {
        this.customers.set(r.customers);
        if (r.site) this.form.patchValue(r.site);
      },
    );
  }
  submit() {
    const values = this.form.getRawValue() as M.SiteRequest;
    const request = this.id ? this.api.update(this.id, values) : this.api.create(values);
    this.save(request, (r) => this.router.navigate(['/office/sites']), this.form);
  }
}
