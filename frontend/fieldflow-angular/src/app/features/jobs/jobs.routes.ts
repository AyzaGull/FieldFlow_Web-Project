import { Routes } from '@angular/router';
export const JOBS_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./list').then((m) => m.JobListPage) },
  { path: 'new', loadComponent: () => import('./editor').then((m) => m.JobEditorPage) },
  { path: ':id/edit', loadComponent: () => import('./editor').then((m) => m.JobEditorPage) },
  { path: ':id', loadComponent: () => import('./detail').then((m) => m.JobDetailPage) },
];
