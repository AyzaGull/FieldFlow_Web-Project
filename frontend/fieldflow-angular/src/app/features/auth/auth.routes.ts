import { Routes } from '@angular/router';

/** Mounted at /login. Module 1 owns this folder. */
export const AUTH_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./pages/login-page.component').then((m) => m.LoginPageComponent) },
];
