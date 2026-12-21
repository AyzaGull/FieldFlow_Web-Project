import { Routes } from '@angular/router';
export const SITES_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./list').then((m) => m.SiteListPage) },
  { path: 'new', loadComponent: () => import('./editor').then((m) => m.SiteEditorPage) },
  { path: ':id/edit', loadComponent: () => import('./editor').then((m) => m.SiteEditorPage) },
];
