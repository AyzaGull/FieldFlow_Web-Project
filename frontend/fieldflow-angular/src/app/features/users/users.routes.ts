import { Routes } from '@angular/router';
export const USERS_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./list').then((m) => m.UserListPage) },
  { path: 'new', loadComponent: () => import('./editor').then((m) => m.UserEditorPage) },
  { path: ':id/edit', loadComponent: () => import('./editor').then((m) => m.UserEditorPage) },
];
