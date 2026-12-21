import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AssignJobRequest, CreateJobRequest, JobDetail, JobHistoryEntry, JobListQuery, JobReport, JobSummary, Paged,
  UnassignJobRequest, UpdateJobRequest,
} from '../models';
import { ApiClient } from './api-client';

/** Owner: MODULE 3. Endpoints: docs/API_CONTRACTS.md section 8. Planner + Administrator. */
@Injectable({ providedIn: 'root' })
export class JobsApi {
  private readonly api = inject(ApiClient);

  list(query: JobListQuery = {}): Observable<Paged<JobSummary>> {
    return this.api.get<Paged<JobSummary>>('/jobs', query);
  }

  get(id: number): Observable<JobDetail> {
    return this.api.get<JobDetail>(`/jobs/${id}`);
  }

  create(request: CreateJobRequest): Observable<JobDetail> {
    return this.api.post<JobDetail>('/jobs', request);
  }

  update(id: number, request: UpdateJobRequest): Observable<JobDetail> {
    return this.api.put<JobDetail>(`/jobs/${id}`, request);
  }

  remove(id: number): Observable<null> {
    return this.api.delete(`/jobs/${id}`);
  }

  assign(id: number, request: AssignJobRequest): Observable<JobDetail> {
    return this.api.post<JobDetail>(`/jobs/${id}/assign`, request);
  }

  unassign(id: number, request: UnassignJobRequest): Observable<JobDetail> {
    return this.api.post<JobDetail>(`/jobs/${id}/unassign`, request);
  }

  history(id: number): Observable<JobHistoryEntry[]> {
    return this.api.get<JobHistoryEntry[]>(`/jobs/${id}/history`);
  }

  /** Report is OWNED by Module 4 (endpoint GET /api/jobs/{id}/report); Module 3 only displays it. */
  report(id: number): Observable<JobReport> {
    return this.api.get<JobReport>(`/jobs/${id}/report`);
  }
}
