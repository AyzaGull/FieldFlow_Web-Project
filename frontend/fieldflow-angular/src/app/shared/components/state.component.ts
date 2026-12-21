import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiException } from '../../core/http/api-exception';

/**
 * THE way to handle the three required states (loading / empty / failed). Wrap every data view:
 *
 *   <ff-state [loading]="loading()" [error]="error()" [empty]="!loading() && rows().length === 0"
 *             emptyTitle="No customers yet" emptyMessage="Add your first customer to get started."
 *             (retry)="reload()">
 *     <table>...</table>
 *     <button ffEmptyAction mat-flat-button>Add customer</button>      <!-- optional, shown in the empty state -->
 *   </ff-state>
 *
 * The projected content is shown only when not loading, not failed and not empty. FROZEN.
 */
@Component({
  selector: 'ff-state',
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    @if (loading()) {
      <div class="ff-state" role="status" aria-live="polite">
        <mat-spinner diameter="40" />
        <p>{{ loadingText() }}</p>
      </div>
    } @else if (error()) {
      <div class="ff-state ff-state-error" role="alert">
        <mat-icon>error_outline</mat-icon>
        <h3>{{ errorTitle() }}</h3>
        <p>{{ errorText() }}</p>
        @if (traceId()) { <p class="ff-state-trace">Reference: {{ traceId() }}</p> }
        <button mat-stroked-button (click)="retry.emit()">Try again</button>
      </div>
    } @else if (empty()) {
      <div class="ff-state ff-state-empty">
        <mat-icon>{{ emptyIcon() }}</mat-icon>
        <h3>{{ emptyTitle() }}</h3>
        @if (emptyMessage()) { <p>{{ emptyMessage() }}</p> }
        <ng-content select="[ffEmptyAction]" />
      </div>
    } @else {
      <ng-content />
    }
  `,
  styles: `
    .ff-state { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
      gap: 8px; padding: 48px 16px; color: var(--ff-text-muted); }
    .ff-state mat-icon { font-size: 48px; width: 48px; height: 48px; color: var(--ff-text-muted); }
    .ff-state h3 { margin: 4px 0 0; font-size: 1.125rem; color: var(--ff-text); }
    .ff-state p { margin: 0; max-width: 42ch; }
    .ff-state-error mat-icon, .ff-state-error h3 { color: var(--ff-danger); }
    .ff-state-trace { font-size: 0.75rem; }
    .ff-state button { margin-top: 12px; }
  `,
})
export class StateComponent {
  readonly loading = input(false);
  /** An ApiException (preferred) or a plain message. */
  readonly error = input<ApiException | string | null>(null);
  readonly empty = input(false);
  readonly loadingText = input('Loading…');
  readonly emptyTitle = input('Nothing here yet');
  readonly emptyMessage = input('');
  readonly emptyIcon = input('inbox');
  readonly retry = output<void>();

  protected errorTitle(): string {
    const e = this.error();
    return e instanceof ApiException && e.isNetworkError ? 'You appear to be offline' : 'We couldn’t load this';
  }
  protected errorText(): string {
    const e = this.error();
    return typeof e === 'string' ? e : (e?.message ?? '');
  }
  protected traceId(): string | null {
    const e = this.error();
    return e instanceof ApiException ? e.traceId : null;
  }
}
