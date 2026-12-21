import { inject, signal, Component, input } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { FormGroup, ReactiveFormsModule, Validators as V } from '@angular/forms';
import { Observable, firstValueFrom } from 'rxjs';
import { NotificationService } from '../core/notify/notification.service';
import { ConfirmService } from '../core/ui/confirm.service';
import { ApiException, errorMessage } from '../core/http/api-exception';
import { applyServerErrors, fieldError } from '../core/forms/form-errors';
export const passwordRules = [V.required, V.minLength(8), V.pattern(/^(?=.*[a-zA-Z])(?=.*\d).+$/)];
export abstract class Page {
  route = inject(ActivatedRoute);
  router = inject(Router);
  notify = inject(NotificationService);
  confirm = inject(ConfirmService);
  id = Number(this.route.snapshot.paramMap.get('id'));
  loading = signal(false);
  saving = signal(false);
  error = signal('');
  banner = signal('');
  private generation = 0;
  async load<T>(source: Observable<T>, show: (data: T) => void, quiet = false) {
    const key = ++this.generation;
    if (!quiet) this.loading.set(true);
    try {
      const data = await firstValueFrom(source);
      if (key === this.generation) {
        this.error.set('');
        show(data);
      }
    } catch (e) {
      if (key === this.generation) this.error.set(errorMessage(e));
    } finally {
      if (key === this.generation) this.loading.set(false);
    }
  }
  async save<T>(
    task: Observable<T>,
    success: (data: T) => void,
    form?: FormGroup,
    message = 'Changes saved',
  ) {
    form?.markAllAsTouched();
    if (form?.invalid || this.saving()) return;
    this.saving.set(true);
    this.banner.set('');
    try {
      const result = await firstValueFrom(task);
      if (message) this.notify.success(message);
      success(result);
    } catch (e) {
      if (e instanceof ApiException && e.code === 'CONCURRENCY_CONFLICT') {
        await this.confirm.ask({
          title: 'This job was changed by someone else',
          message: e.message,
          confirmText: 'Reload',
        });
        location.reload();
        return;
      }
      if (form) applyServerErrors(form, e);
      this.banner.set(errorMessage(e));
      if (!form) this.notify.error(e);
    } finally {
      this.saving.set(false);
    }
  }
}
@Component({
  selector: 'ff-input',
  imports: [ReactiveFormsModule],
  template: ` <label [formGroup]="group()"
    >{{ label() }}
    @if (type() === 'textarea') {
      <textarea rows="4" [formControlName]="name()"></textarea>
    } @else {
      <input
        [type]="type()"
        [formControlName]="name()"
        [attr.autocomplete]="auto()"
        [attr.step]="type() === 'number' ? 'any' : null"
      />
    }
    @if (control?.touched && control?.invalid) {
      <small role="alert">{{ describe(control) }}</small>
    }
  </label>`,
})
export class InputComponent {
  group = input.required<FormGroup>();
  name = input.required<string>();
  label = input.required<string>();
  type = input('text');
  auto = input<string | null>(null);
  describe = fieldError;
  get control() {
    return this.group().get(this.name());
  }
}
