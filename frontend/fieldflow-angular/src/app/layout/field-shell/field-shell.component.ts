import { signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { LogoutHookRegistry } from '../../core/auth/logout-hooks';
import { ConfirmService } from '../../core/ui/confirm.service';
import { DutyService } from '../../features/field/services/duty.service';
import { LocationService } from '../../features/field/services/location.service';
import { OutboxService, Pending } from '../../features/field/services/outbox.service';
import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthStore } from '../../core/auth/auth.store';

@Component({
  host: { '(window:online)': 'online.set(true)', '(window:offline)': 'online.set(false)' },
  selector: 'ff-field-shell',
  providers: [DutyService, LocationService, OutboxService],
  imports: [
    MatButtonModule,
    DatePipe,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatIconModule,
    MatMenuModule,
  ],
  template: `
    <div class="ff-field ff-fs">
      <header class="ff-fs-top">
        <span class="ff-fs-brand"><mat-icon>route</mat-icon> FieldFlow</span>
        <button mat-flat-button [disabled]="duty.busy()" (click)="duty.pending() ? duty.restore() : duty.since() ? duty.end() : duty.start()">
          {{ duty.pending() ? 'Retry stop' : duty.since() ? 'Go off duty' : 'Go on duty' }}
        </button>
      </header>
      <main class="ff-fs-main ff-stack">
        @if (duty.since()) {
          <p class="ff-note">
            On duty since {{ duty.since() | date: 'HH:mm' }} · Keep this app open while on duty
          </p>
        }
        @if (duty.pending() && !duty.busy()) {
          <p role="status">Tracking stopped here. Reconnect to close the shift.</p>
        }
        @if (duty.location.warning()) {
          <p role="alert">{{ duty.location.warning() }}</p>
        }
        @if (!online()) {
          <p class="ff-note">You're offline — reports are saved on this phone and sent later</p>
        }
        @if (box.count()) {
          <section class="ff-card">
            <div class="ff-split">
              <strong>{{ box.count() }} waiting to send</strong
              ><button mat-button (click)="box.retry()">Send now</button>
            </div>
            @for (i of box.items(); track i.clientSubmissionId) {
              @if (i.state === 'rejected') {
                <p role="alert">{{ i.job.title }} · {{ i.lastError }}</p>
                <a mat-button [routerLink]="['/field/jobs', i.jobId, 'report']">Edit</a
                ><button mat-button (click)="discard(i)">Discard</button>
              }
            }
          </section>
        }
        <router-outlet />
      </main>

      <nav class="ff-fs-bottom" aria-label="Main">
        <a routerLink="/field/jobs" routerLinkActive="ff-fs-active"
          ><mat-icon>assignment</mat-icon><span>My jobs</span></a
        >
        <a routerLink="/field/profile" routerLinkActive="ff-fs-active"
          ><mat-icon>person</mat-icon><span>Profile</span></a
        >
        <button type="button" (click)="logout()"><mat-icon>logout</mat-icon><span>Log out</span></button>
      </nav>
    </div>
  `,
  styles: `
    .ff-fs {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      background: var(--ff-bg);
    }
    .ff-fs-top {
      position: sticky;
      top: 0;
      z-index: 5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-height: 64px;
      padding: 0 16px;
      background: var(--ff-nav-bg);
      color: var(--ff-primary-contrast);
    }
    .ff-fs-top button:not(:disabled) {
      background: var(--ff-surface);
      color: var(--ff-nav-bg);
    }
    .ff-fs-brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: 1.1rem;
    }
    .ff-fs-user {
      font-size: 0.9rem;
      opacity: 0.9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 40vw;
    }
    .ff-fs-main {
      flex: 1;
      padding: 16px 16px 96px;
      width: 100%;
      max-width: 640px;
      margin: 0 auto;
    }
    .ff-fs-bottom {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 5;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      background: var(--ff-surface);
      border-top: 1px solid var(--ff-border);
      padding-bottom: env(safe-area-inset-bottom);
    }
    .ff-fs-bottom a,
    .ff-fs-bottom button {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      min-height: 64px;
      border: 0;
      background: none;
      color: var(--ff-text-muted);
      text-decoration: none;
      font: inherit;
      font-size: 1rem;
      cursor: pointer;
    }
    .ff-fs-bottom .ff-fs-active {
      color: var(--ff-primary);
      font-weight: 600;
    }
  `,
})
export class FieldShellComponent {
  protected readonly auth = inject(AuthStore);

  duty = inject(DutyService);
  box = inject(OutboxService);
  online = signal(navigator.onLine);
  confirm = inject(ConfirmService);
  unregister = inject(LogoutHookRegistry).register(() => this.duty.end(true));
  ngOnDestroy() {
    this.unregister();
  }
  async logout() {
    if (
      !this.box.count() ||
      (await this.confirm.ask({
        title: 'Reports waiting',
        message: 'Unsent reports stay on this phone until you sign in again.',
        confirmText: 'Log out',
      }))
    )
      await this.auth.logout();
  }
  async discard(item: Pending) {
    if (
      await this.confirm.ask({
        title: 'Discard report?',
        message: 'This removes the saved report from this phone.',
        danger: true,
      })
    )
      await this.box.discard(item);
  }
}
