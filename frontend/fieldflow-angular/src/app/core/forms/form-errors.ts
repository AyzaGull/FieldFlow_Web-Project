import { AbstractControl, FormGroup, ValidationErrors } from '@angular/forms';
import { ApiException } from '../http/api-exception';

/**
 * Server-side validation errors -> the right form field (teacher requirement).
 *   catch (e) { if (!applyServerErrors(this.form, e)) this.notify.error(e); }
 * Returns true when at least one field error was attached. Unknown keys are ignored here and
 * should be shown by the caller (use `serverErrorSummary`).
 * The error is stored under the key "server" and cleared automatically when the user edits the field.
 */
export function applyServerErrors(form: FormGroup, error: unknown): boolean {
  if (!(error instanceof ApiException) || !error.fieldErrors) return false;
  let applied = false;
  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    const control = form.get(field);
    if (!control) continue;
    control.setErrors({ ...(control.errors ?? {}), server: messages[0] });
    control.markAsTouched();
    applied = true;
  }
  return applied;
}

/** Field errors that did not match any control (so the page can show them in a banner). */
export function unmatchedServerErrors(form: FormGroup, error: unknown): string[] {
  if (!(error instanceof ApiException) || !error.fieldErrors) return [];
  return Object.entries(error.fieldErrors).filter(([f]) => !form.get(f)).flatMap(([, m]) => m);
}

const MESSAGES: Record<string, (e: ValidationErrors) => string> = {
  required: () => 'This field is required.',
  email: () => 'Enter a valid email address.',
  minlength: (e) => `Enter at least ${e['minlength'].requiredLength} characters.`,
  maxlength: (e) => `Use at most ${e['maxlength'].requiredLength} characters.`,
  min: (e) => `Must be at least ${e['min'].min}.`,
  max: (e) => `Must be at most ${e['max'].max}.`,
  pattern: () => 'The format is not valid.',
  server: (e) => String(e['server']),
};

/** Text for the first error of a control — use inside <mat-error>{{ fieldError(form.controls.x) }}</mat-error>. */
export function fieldError(control: AbstractControl | null): string {
  const errors = control?.errors;
  if (!errors) return '';
  const key = Object.keys(errors)[0];
  return (MESSAGES[key] ?? (() => 'This value is not valid.'))(errors);
}
