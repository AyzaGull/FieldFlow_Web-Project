import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Paged, SiteDto, SiteListQuery, SiteLookup, SiteRequest } from '../models';
import { ApiClient } from './api-client';

/** Owner: MODULE 2. Endpoints: docs/API_CONTRACTS.md section 7. Planner + Administrator. */
@Injectable({ providedIn: 'root' })
export class SitesApi {
  private readonly api = inject(ApiClient);

  list(query: SiteListQuery = {}): Observable<Paged<SiteDto>> {
    return this.api.get<Paged<SiteDto>>('/sites', query);
  }

  /** For job-form drop-downs. Optionally filtered to one customer. */
  lookup(customerId?: number): Observable<SiteLookup[]> {
    return this.api.get<SiteLookup[]>('/sites/lookup', { customerId });
  }

  get(id: number): Observable<SiteDto> {
    return this.api.get<SiteDto>(`/sites/${id}`);
  }

  create(request: SiteRequest): Observable<SiteDto> {
    return this.api.post<SiteDto>('/sites', request);
  }

  update(id: number, request: SiteRequest): Observable<SiteDto> {
    return this.api.put<SiteDto>(`/sites/${id}`, request);
  }

  remove(id: number): Observable<null> {
    return this.api.delete(`/sites/${id}`);
  }
}
