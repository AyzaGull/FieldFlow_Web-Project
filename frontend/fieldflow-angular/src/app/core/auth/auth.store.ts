import { Injectable, Injector, computed, inject, signal } from '@angular/core';
import {timeout} from 'rxjs';
import { Router } from '@angular/router';
import { STORAGE_KEYS } from '../config/app-config';
import { LoginResponse, UserDto, UserRole } from '../models';
import { LogoutHookRegistry } from './logout-hooks';
import { AuthApi } from '../api/auth.api';

interface Session {
  accessToken: string;
  expiresAt: string;
  user: UserDto;
  landingPath: string;
}

/**
 * Single source of truth for "who is logged in". Starter-provided, owned by MODULE 1 afterwards
 * (internals may be improved; the public members below must keep their names and meaning).
 *
 * Storage decision: the token is kept in localStorage so a phone browser that is closed and re-opened
 * during a shift stays signed in. Trade-off (documented in ARCHITECTURE.md): readable by scripts on the same
 * origin, which is why we ship no third-party scripts and Angular escapes all template output.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly hooks = inject(LogoutHookRegistry);

  private readonly session = signal<Session | null>(this.restore());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly role = computed<UserRole | null>(() => this.session()?.user.role ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly landingPath = computed(() => this.session()?.landingPath ?? '/login');

  /** Read by the auth interceptor on every request. */
  get token(): string | null {
    return this.session()?.accessToken ?? null;
  }

  hasRole(...roles: UserRole[]): boolean {
    const r = this.role();
    return r !== null && roles.includes(r);
  }

  /** Call after a successful POST /api/auth/login. */
  setSession(res: LoginResponse): void {
    const s: Session = { accessToken: res.accessToken, expiresAt: res.expiresAt, user: res.user, landingPath: res.landingPath };
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(s));
    this.session.set(s);
  }

  /** Keep the stored user in sync after a profile edit. */
  updateUser(user: UserDto): void {
    const s = this.session();
    if (!s) return;
    this.setSession({ accessToken: s.accessToken, tokenType: 'Bearer', expiresAt: s.expiresAt, user, landingPath: s.landingPath });
  }

  /** User pressed "Log out": run feature hooks, tell the server (best effort), clear, go to /login. */
  async logout(): Promise<void> {
    await this.hooks.runAll();
    try {
      await new Promise<void>((resolve) =>
        this.injector.get(AuthApi).logout().pipe(timeout(2500)).subscribe({ next: () => resolve(), error: () => resolve() }));
    } finally {
      this.clear();
      await this.router.navigateByUrl('/login');
    }
  }

  /** Token rejected by the server (401) or expired: clear and go to /login without calling the API. */
  expire(): void {
    this.clear();
    void this.router.navigate(['/login'], { queryParams: { expired: 1 } });
  }

  private clear(): void {
    localStorage.removeItem(STORAGE_KEYS.session);
    this.session.set(null);
  }

  private restore(): Session | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.session);
      if (!raw) return null;
      const s = JSON.parse(raw) as Session;
      if (!s.accessToken || new Date(s.expiresAt).getTime() <= Date.now()) {
        localStorage.removeItem(STORAGE_KEYS.session);
        return null;
      }
      return s;
    } catch {
      return null;
    }
  }
}
