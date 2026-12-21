import { Routes } from '@angular/router';
import { MyJobsPage, VisitPage } from './visits';
import { ReportPage } from './report';
export const FIELD_ROUTES: Routes = [
  { path: 'jobs', component: MyJobsPage },
  { path: 'jobs/:id/report', component: ReportPage },
  { path: 'jobs/:id', component: VisitPage },
];
