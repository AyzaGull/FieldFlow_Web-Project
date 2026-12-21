import { Routes } from '@angular/router';
import { authGuard, guestGuard, landingGuard, roleGuard } from './core/auth/guards';
import { FieldShellComponent } from './layout/field-shell/field-shell.component';
import { OfficeShellComponent } from './layout/office-shell/office-shell.component';

/**
 * THE route table. FROZEN — every module's routes are already mounted; each module edits only its own
 * features/<name>/<name>.routes.ts file. Role checks here are for UX; the API enforces roles for real.
 */
const profile = { path: 'profile', loadComponent: () => import('./features/auth/pages/profile-page.component').then((m) => m.ProfilePageComponent) };

export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [landingGuard], children: [] },

  { path: 'login', canActivate: [guestGuard], loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES) },

  {
    path: 'office',
    component: OfficeShellComponent,
    canActivate: [authGuard, roleGuard('Administrator', 'Planner')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadChildren: () => import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES) },        // Module 3
      { path: 'schedule', loadChildren: () => import('./features/schedule/schedule.routes').then((m) => m.SCHEDULE_ROUTES) },            // Module 3
      { path: 'jobs', loadChildren: () => import('./features/jobs/jobs.routes').then((m) => m.JOBS_ROUTES) },                            // Module 3
      { path: 'map', loadChildren: () => import('./features/map/map.routes').then((m) => m.MAP_ROUTES) },                                // Module 3
      { path: 'customers', loadChildren: () => import('./features/customers/customers.routes').then((m) => m.CUSTOMERS_ROUTES) },       // Module 2
      { path: 'sites', loadChildren: () => import('./features/sites/sites.routes').then((m) => m.SITES_ROUTES) },                        // Module 2
      { path: 'staff', canActivate: [roleGuard('Administrator')], loadChildren: () => import('./features/users/users.routes').then((m) => m.USERS_ROUTES) }, // Module 1
      profile,                                                                                                                           // Module 1
    ],
  },

  {
    path: 'field',
    component: FieldShellComponent,
    canActivate: [authGuard, roleGuard('FieldStaff')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'jobs' },
      profile,                                                                                                                           // Module 1
      { path: '', loadChildren: () => import('./features/field/field.routes').then((m) => m.FIELD_ROUTES) },                             // Module 4 (jobs, jobs/:id, ...)
    ],
  },

  { path: '**', redirectTo: '' },
];
