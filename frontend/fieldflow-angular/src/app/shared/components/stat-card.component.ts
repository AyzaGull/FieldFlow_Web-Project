import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/** Dashboard tile: big number, label, icon. `tone` picks the colour. Optional link. FROZEN. */
@Component({
  selector: 'ff-stat-card',
  imports: [MatIconModule, RouterLink],
  template: `
    <a class="ff-stat" [class]="'ff-tone-' + tone()" [routerLink]="link()" [queryParams]="queryParams()" [attr.aria-label]="label() + ': ' + value()">
      <mat-icon class="ff-stat-icon">{{ icon() }}</mat-icon>
      <div>
        <div class="ff-stat-value">{{ value() }}</div>
        <div class="ff-stat-label">{{ label() }}</div>
      </div>
    </a>
  `,
  styles: `
    :host { display: block; }
    .ff-stat { display: flex; align-items: center; gap: 16px; padding: 20px; background: var(--ff-surface); border: 1px solid var(--ff-border);
      border-radius: var(--ff-radius); text-decoration: none; color: inherit; box-shadow: var(--ff-shadow-sm); }
    a.ff-stat[href]:hover { border-color: var(--ff-primary); }
    .ff-stat-icon { font-size: 28px; width: 52px; height: 52px; display: grid; place-items: center; border-radius: 14px; }
    .ff-stat-value { font-size: 2rem; font-weight: 700; line-height: 1.1; }
    .ff-stat-label { color: var(--ff-text-muted); font-size: 0.9rem; margin-top: 2px; }
    .ff-tone-primary .ff-stat-icon { background: var(--ff-status-assigned-bg); color: var(--ff-status-assigned); }
    .ff-tone-success .ff-stat-icon { background: var(--ff-status-completed-bg); color: var(--ff-status-completed); }
    .ff-tone-warning .ff-stat-icon { background: var(--ff-status-started-bg); color: var(--ff-status-started); }
    .ff-tone-danger  .ff-stat-icon { background: var(--ff-status-failed-bg); color: var(--ff-status-failed); }
    .ff-tone-muted   .ff-stat-icon { background: var(--ff-status-created-bg); color: var(--ff-status-created); }
  `,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number | string>();
  readonly icon = input('insights');
  readonly tone = input<'primary' | 'success' | 'warning' | 'danger' | 'muted'>('primary');
  readonly link = input<string | string[] | null>(null);
  readonly queryParams = input<Record<string, string | number | boolean> | null>(null);
}
