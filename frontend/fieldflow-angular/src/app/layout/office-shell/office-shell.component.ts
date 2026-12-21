import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthStore } from '../../core/auth/auth.store';
import { OFFICE_NAV } from './office-nav';

/** Layout for Administrator + Planner (desktop first; side drawer collapses under 960px). FROZEN. */
@Component({
  selector: 'ff-office-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatToolbarModule, MatListModule, MatIconModule, MatButtonModule, MatMenuModule],
  template: `
    <mat-sidenav-container class="ff-shell">
      <mat-sidenav #drawer [mode]="isNarrow() ? 'over' : 'side'" [opened]="!isNarrow()" class="ff-drawer">
        <div class="ff-brand"><mat-icon>route</mat-icon><span>FieldFlow</span></div>
        <mat-nav-list>
          @for (item of nav(); track item.path) {
            <a mat-list-item [routerLink]="item.path" routerLinkActive="ff-nav-active" (click)="closeIfNarrow()">
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle>{{ item.label }}</span>
            </a>
          }
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar class="ff-topbar">
          @if (isNarrow()) {
            <button mat-icon-button (click)="drawer.toggle()" aria-label="Open navigation"><mat-icon>menu</mat-icon></button>
          }
          <span class="ff-spacer"></span>
          <button mat-button [matMenuTriggerFor]="userMenu" class="ff-usermenu">
            <mat-icon>account_circle</mat-icon>
            <span class="ff-username">{{ auth.user()?.fullName }}</span>
            <span class="ff-role">{{ auth.role() }}</span>
          </button>
          <mat-menu #userMenu="matMenu">
            <a mat-menu-item routerLink="/office/profile"><mat-icon>person</mat-icon>My profile</a>
            <button mat-menu-item (click)="auth.logout()"><mat-icon>logout</mat-icon>Log out</button>
          </mat-menu>
        </mat-toolbar>
        <main class="ff-main"><router-outlet /></main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    .ff-shell { height: 100vh; background: var(--ff-bg); }
    .ff-drawer { width: 248px; background: var(--ff-nav-bg); color: #fff; border-right: 0; }
    .ff-brand { display: flex; align-items: center; gap: 10px; height: 64px; padding: 0 20px; font-weight: 700; font-size: 1.25rem; color: #fff; }
    .ff-brand mat-icon { color: var(--ff-nav-accent); }
    .ff-drawer a[mat-list-item] { --mdc-list-list-item-label-text-color: #d6e2f5; --mat-list-list-item-label-text-color: #d6e2f5;
      --mat-list-list-item-leading-icon-color: #9db6dd; margin: 2px 8px; border-radius: 10px; color: #d6e2f5; }
    .ff-drawer a.ff-nav-active { background: rgba(255, 255, 255, 0.14); color: #fff; }
    .ff-topbar { position: sticky; top: 0; z-index: 5; background: var(--ff-surface); border-bottom: 1px solid var(--ff-border); height: 64px; }
    .ff-spacer { flex: 1; }
    .ff-usermenu { height: 44px; }
    .ff-username { margin: 0 8px; font-weight: 600; }
    .ff-role { color: var(--ff-text-muted); font-size: 0.8rem; }
    .ff-main { padding: 24px; max-width: 1280px; margin: 0 auto; }
    @media (max-width: 600px) { .ff-main { padding: 16px; } .ff-role { display: none; } }
  `,
})
export class OfficeShellComponent {
  protected readonly auth = inject(AuthStore);
  private readonly drawer = viewChild.required<MatSidenav>('drawer');
  protected readonly isNarrow = toSignal(
    inject(BreakpointObserver).observe('(max-width: 959px)').pipe(map((r) => r.matches)), { initialValue: false });
  protected readonly nav = computed(() => OFFICE_NAV.filter((i) => this.auth.hasRole(...i.roles)));

  protected closeIfNarrow(): void {
    if (this.isNarrow()) void this.drawer().close();
  }
}
