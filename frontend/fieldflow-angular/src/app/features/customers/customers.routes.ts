import { Routes } from '@angular/router';
export const CUSTOMERS_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./list').then((m) => m.CustomerListPage) },
  { path: 'new', loadComponent: () => import('./editor').then((m) => m.CustomerEditorPage) },
  { path: ':id/edit', loadComponent: () => import('./editor').then((m) => m.CustomerEditorPage) },
  { path: ':id', loadComponent: () => import('./detail').then((m) => m.CustomerDetailPage) },
];
