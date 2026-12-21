import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/** Title row at the top of every office page: optional back link, title, subtitle, and a slot for action buttons. FROZEN. */
@Component({
  selector: 'ff-page-header',
  imports: [MatIconModule, RouterLink],
  template: `
    <header class="ff-ph">
      <div class="ff-ph-text">
        @if (backLink()) {
          <a class="ff-ph-back" [routerLink]="backLink()"><mat-icon>arrow_back</mat-icon>{{ backLabel() }}</a>
        }
        <h1>{{ title() }}</h1>
        @if (subtitle()) { <p>{{ subtitle() }}</p> }
      </div>
      <div class="ff-ph-actions"><ng-content /></div>
    </header>
  `,
  styles: `
    .ff-ph { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
    h1 { margin: 0; font-size: 1.625rem; font-weight: 650; letter-spacing: -0.01em; }
    p { margin: 4px 0 0; color: var(--ff-text-muted); }
    .ff-ph-back { display: inline-flex; align-items: center; gap: 4px; color: var(--ff-text-muted); text-decoration: none; font-size: 0.875rem; margin-bottom: 4px; }
    .ff-ph-back mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .ff-ph-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly backLink = input<string | string[] | null>(null);
  readonly backLabel = input('Back');
}
