import { Component, inject, signal } from '@angular/core';
import { fieldError } from '../../core/forms/form-errors';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime } from 'rxjs';
import { Page, InputComponent, passwordRules } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import * as M from '../../core/models';
import { UsersApi } from '../../core/api/users.api';
@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    StateComponent,
    MatTableModule,
    MatPaginatorModule,
    InputComponent,
  ],
  templateUrl: './list.html',
})
export class UserListPage extends Page {
  api = inject(UsersApi);
  fb = inject(FormBuilder).nonNullable;
  roles = M.USER_ROLES;
  selected = signal<M.UserDto | null>(null);
  reset = this.fb.group({ newPassword: ['', passwordRules] });
  columns = ['Name', 'Role', 'Status', 'Actions'];
  rows = signal<M.UserDto[]>([]);
  total = signal(0);
  page = 1;
  size = 20;
  describe = fieldError;
  form = this.fb.group({
    search: [''],
    role: this.fb.control<M.UserRole | null>(null),
    isActive: this.fb.control<boolean | null>(null),
  });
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
    this.load(this.api.list({ ...q, page: this.page, pageSize: this.size } as M.UserListQuery), (v) => {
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
    this.router.navigate(['/office/staff', id, 'edit']);
  }
  async remove(r: M.UserDto) {
    if (
      await this.confirm.ask({
        title: 'Delete staff member?',
        message: r.fullName,
        danger: true,
        confirmText: 'Delete',
      })
    )
      this.save(this.api.remove(r.id), () => this.reload(), undefined, 'Record deleted');
  }
  async toggle(r: M.UserDto) {
    if (
      await this.confirm.ask({
        title: r.isActive ? 'Deactivate user?' : 'Activate user?',
        message: r.fullName,
        danger: r.isActive,
      })
    )
      this.save(this.api.setActive(r.id, !r.isActive), () => this.reload());
  }
  resetPassword(modal: HTMLDialogElement) {
    this.save(
      this.api.resetPassword(this.selected()!.id, this.reset.getRawValue()),
      () => modal.close(),
      this.reset,
      'Password reset',
    );
  }
}
