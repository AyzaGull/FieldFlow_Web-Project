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
import * as M from '../../core/models';
import { SitesApi } from '../../core/api/sites.api';
import { CustomersApi } from '../../core/api/customers.api';
@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    StateComponent,
    MatTableModule,
    MatPaginatorModule,
  ],
  templateUrl: './list.html',
})
export class SiteListPage extends Page {
  api = inject(SitesApi);
  fb = inject(FormBuilder).nonNullable;
  customers = signal<M.CustomerLookup[]>([]);
  columns = ['Site', 'Customer', 'Address', 'City', 'Actions'];
  rows = signal<M.SiteDto[]>([]);
  total = signal(0);
  page = 1;
  size = 20;
  describe = fieldError;
  form = this.fb.group({
    search: [''],
    customerId: this.fb.control<number | null>(
      Number(this.route.snapshot.queryParamMap.get('customerId')) || null,
    ),
    city: [''],
    sort: this.fb.control<M.SiteListQuery['sort']>('name'),
  });
  constructor() {
    super();
    this.load(inject(CustomersApi).lookup(), (v) => {
      this.customers.set(v);
      this.reload();
    });
    this.form.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.page = 1;
      this.reload();
    });
  }
  clear() {
    this.form.reset({ customerId: null });
  }
  reload() {
    const q = this.form.getRawValue();
    this.load(this.api.list({ ...q, page: this.page, pageSize: this.size } as M.SiteListQuery), (v) => {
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
    this.router.navigate(['/office/sites', id, 'edit']);
  }
  async remove(r: M.SiteDto) {
    if (
      await this.confirm.ask({ title: 'Delete site?', message: r.name, danger: true, confirmText: 'Delete' })
    )
      this.save(this.api.remove(r.id), () => this.reload(), undefined, 'Record deleted');
  }
}
