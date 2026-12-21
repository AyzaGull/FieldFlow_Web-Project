import { Component, inject } from '@angular/core';
import { fieldError } from '../../core/forms/form-errors';
import { FormBuilder, ReactiveFormsModule, Validators as V } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Page, InputComponent, passwordRules } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import * as M from '../../core/models';
import { UsersApi } from '../../core/api/users.api';
@Component({
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, StateComponent, InputComponent],
  templateUrl: './editor.html',
})
export class UserEditorPage extends Page {
  api = inject(UsersApi);
  fb = inject(FormBuilder).nonNullable;
  initialActive = false;
  describe = fieldError;
  roles = M.USER_ROLES;
  form = this.fb.group({
    fullName: ['', [V.required, V.minLength(2), V.maxLength(100)]],
    email: ['', [V.required, V.email, V.maxLength(190)]],
    phone: ['', V.maxLength(30)],
    role: this.fb.control<M.UserRole>('FieldStaff'),
    isActive: [true],
    password: ['', this.id ? [] : passwordRules],
  });
  ngOnInit() {
    this.reload();
  }
  reload() {
    if (this.id)
      this.load(this.api.get(this.id), (v) => {
        this.initialActive = v.isActive;
        this.form.patchValue({ ...v, phone: v.phone ?? '' });
      });
  }
  async submit() {
    const { password, ...values } = this.form.getRawValue();
    if (
      this.id &&
      this.initialActive !== values.isActive &&
      !(await this.confirm.ask({
        title: 'Change account access?',
        message: values.fullName,
        danger: !values.isActive,
      }))
    )
      return;
    const request = this.id ? this.api.update(this.id, values) : this.api.create({ ...values, password });
    this.save(request, (r) => this.router.navigate(['/office/staff']), this.form);
  }
}
