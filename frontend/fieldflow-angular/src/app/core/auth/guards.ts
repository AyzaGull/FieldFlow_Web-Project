import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models';
import { AuthStore } from './auth.store';

/** Must be logged in, else -> /login. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/login']);
};

/** Must have one of the roles, else -> the user's own landing page. Always combine with authGuard. */
export const roleGuard = (...roles: UserRole[]): CanActivateFn => () => {
  const auth = inject(AuthStore);
  return auth.hasRole(...roles) ? true : inject(Router).parseUrl(auth.isLoggedIn() ? auth.landingPath() : '/login');
};

/** For /login: already logged in -> go straight to the landing page. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return auth.isLoggedIn() ? inject(Router).parseUrl(auth.landingPath()) : true;
};

/** For "/": send everyone to where they belong. */
export const landingGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return inject(Router).parseUrl(auth.isLoggedIn() ? auth.landingPath() : '/login');
};
