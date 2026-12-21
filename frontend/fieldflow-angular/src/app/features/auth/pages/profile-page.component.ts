import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators as V } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { AuthApi } from '../../../core/api/auth.api';
import { AuthStore } from '../../../core/auth/auth.store';
import { Page, InputComponent, passwordRules } from '../../../shared/page';
@Component({
  imports: [ReactiveFormsModule, MatButtonModule, InputComponent],
  template: ` <div class="ff-stack ff-editor">
    <h1>My profile</h1>
    <p>{{ auth.user()?.email }} · {{ auth.role() }}</p>
    @if (banner()) {
      <p role="alert">{{ banner() }}</p>
    }
    <form class="ff-stack ff-card" [formGroup]="form" (ngSubmit)="update()">
      <ff-input [group]="form" name="fullName" label="Full name" /><ff-input
        [group]="form"
        name="phone"
        label="Phone"
        type="tel"
      />
      <button mat-flat-button [disabled]="saving()">Save profile</button>
    </form>
    <form class="ff-stack ff-card" [formGroup]="password" (ngSubmit)="change()">
      <h2>Change password</h2>
      <ff-input [group]="password" name="currentPassword" label="Current password" type="password" />
      <ff-input [group]="password" name="newPassword" label="New password" type="password" />
      <p class="ff-muted">Use at least 8 characters, including a letter and a number.</p>
      <button mat-stroked-button [disabled]="saving()">Change password</button>
    </form>
  </div>`,
})
export class ProfilePageComponent extends Page {
  api = inject(AuthApi);
  auth = inject(AuthStore);
  fb = inject(FormBuilder).nonNullable;
  form = this.fb.group({
    fullName: [this.auth.user()?.fullName ?? '', [V.required, V.minLength(2), V.maxLength(100)]],
    phone: [this.auth.user()?.phone ?? '', V.maxLength(30)],
  });
  password = this.fb.group({ currentPassword: ['', V.required], newPassword: ['', passwordRules] });
  update() {
    this.save(this.api.updateProfile(this.form.getRawValue()), (u) => this.auth.updateUser(u), this.form);
  }
  change() {
    this.save(
      this.api.changePassword(this.password.getRawValue()),
      () => this.password.reset(),
      this.password,
      'Password changed',
    );
  }
}
