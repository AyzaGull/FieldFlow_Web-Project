import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CustomerDto, CustomerListQuery, CustomerLookup, CustomerRequest, Paged } from '../models';
import { ApiClient } from './api-client';

/** Owner: MODULE 2. Endpoints: docs/API_CONTRACTS.md section 6. Planner + Administrator. */
@Injectable({ providedIn: 'root' })
export class CustomersApi {
  private readonly api = inject(ApiClient);

  list(query: CustomerListQuery = {}): Observable<Paged<CustomerDto>> {
    return this.api.get<Paged<CustomerDto>>('/customers', query);
  }

  lookup(): Observable<CustomerLookup[]> {
    return this.api.get<CustomerLookup[]>('/customers/lookup');
  }

  get(id: number): Observable<CustomerDto> {
    return this.api.get<CustomerDto>(`/customers/${id}`);
  }

  create(request: CustomerRequest): Observable<CustomerDto> {
    return this.api.post<CustomerDto>('/customers', request);
  }

  update(id: number, request: CustomerRequest): Observable<CustomerDto> {
    return this.api.put<CustomerDto>(`/customers/${id}`, request);
  }

  remove(id: number): Observable<null> {
    return this.api.delete(`/customers/${id}`);
  }
}
