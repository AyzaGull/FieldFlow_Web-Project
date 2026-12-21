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
export class CustomerListPage extends Page {
  api = inject(CustomersApi);
  fb = inject(FormBuilder).nonNullable;
  columns = ['Customer', 'Contact', 'Email', 'Phone', 'Sites', 'Actions'];
  rows = signal<M.CustomerDto[]>([]);
  total = signal(0);
  page = 1;
  size = 20;
  describe = fieldError;
  form = this.fb.group({ search: [''], sort: this.fb.control<M.CustomerListQuery['sort']>('name') });
  constructor() {
    super();
    this.reload();
    this.form.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      this.page = 1;
      this.reload();
    });
  }
  clear() {
    this.form.reset({});
  }
  reload() {
    const q = this.form.getRawValue();
    this.load(this.api.list({ ...q, page: this.page, pageSize: this.size } as M.CustomerListQuery), (v) => {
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
    this.router.navigate(['/office/customers', id]);
  }
  async remove(r: M.CustomerDto) {
    if (
      await this.confirm.ask({
        title: 'Delete customer?',
        message: r.name,
        danger: true,
        confirmText: 'Delete',
      })
    )
      this.save(this.api.remove(r.id), () => this.reload(), undefined, 'Record deleted');
  }
}
