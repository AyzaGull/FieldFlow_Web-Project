import { Component, inject } from '@angular/core';
import { fieldError } from '../../core/forms/form-errors';
import { FormBuilder, ReactiveFormsModule, Validators as V } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Page, InputComponent } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import * as M from '../../core/models';
import { CustomersApi } from '../../core/api/customers.api';
@Component({
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, StateComponent, InputComponent],
  templateUrl: './editor.html',
})
export class CustomerEditorPage extends Page {
  api = inject(CustomersApi);
  fb = inject(FormBuilder).nonNullable;
  describe = fieldError;
  form = this.fb.group({
    name: ['', [V.required, V.maxLength(150)]],
    email: this.fb.control<string | null>(null, [V.email, V.maxLength(190)]),
    contactName: this.fb.control<string | null>(null, V.maxLength(100)),
    phone: this.fb.control<string | null>(null, V.maxLength(30)),
    notes: this.fb.control<string | null>(null, V.maxLength(500)),
  });
  ngOnInit() {
    this.reload();
  }
  reload() {
    if (this.id) this.load(this.api.get(this.id), (v) => this.form.patchValue(v));
  }
  submit() {
    const values = this.form.getRawValue();
    const request = this.id ? this.api.update(this.id, values) : this.api.create(values);
    this.save(request, (r) => this.router.navigate(['/office/customers', r.id]), this.form);
  }
}
