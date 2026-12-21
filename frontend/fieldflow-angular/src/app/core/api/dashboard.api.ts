import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { DashboardSummary } from '../models';
import { ApiClient } from './api-client';

/** Owner: MODULE 3. Endpoint: docs/API_CONTRACTS.md section 10. Figures are computed by SQL on the server. */
@Injectable({ providedIn: 'root' })
export class DashboardApi {
  private readonly api = inject(ApiClient);

  summary(date?: string): Observable<DashboardSummary> {
    return this.api.get<DashboardSummary>('/dashboard/summary', { date });
  }
}
