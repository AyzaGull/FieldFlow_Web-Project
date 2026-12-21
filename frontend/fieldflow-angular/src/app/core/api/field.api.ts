import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CompleteJobPayload, DutyState, FailJobRequest, JobDetail, JobReport, JobSummary, LocationPingRequest,
  LocationPingResponse,
} from '../models';
import { ApiClient } from './api-client';

/** Owner: MODULE 4. Endpoints: docs/API_CONTRACTS.md section 12. FieldStaff only. */
@Injectable({ providedIn: 'root' })
export class FieldApi {
  private readonly api = inject(ApiClient);

  /** My jobs for a date (default today), already ordered: window start, then priority. */
  myJobs(date?: string): Observable<JobSummary[]> {
    return this.api.get<JobSummary[]>('/field/jobs', { date });
  }

  job(id: number): Observable<JobDetail> {
    return this.api.get<JobDetail>(`/field/jobs/${id}`);
  }

  start(id: number): Observable<JobDetail> {
    return this.api.post<JobDetail>(`/field/jobs/${id}/start`);
  }

  fail(id: number, request: FailJobRequest): Observable<JobDetail> {
    return this.api.post<JobDetail>(`/field/jobs/${id}/fail`, request);
  }

  /** Report + status change to Completed in ONE atomic request (multipart/form-data). */
  complete(id: number, payload: CompleteJobPayload): Observable<JobReport> {
    const form = new FormData();
    form.append('clientSubmissionId', payload.clientSubmissionId);
    form.append('notes', payload.notes);
    payload.photos.forEach((p, i) => form.append('photos', p, `photo-${i + 1}.jpg`));
    form.append('signature', payload.signature, 'signature.png');
    return this.api.postForm<JobReport>(`/field/jobs/${id}/complete`, form);
  }

  report(jobId: number): Observable<JobReport> {
    return this.api.get<JobReport>(`/jobs/${jobId}/report`);
  }

  duty(): Observable<DutyState> {
    return this.api.get<DutyState>('/field/duty');
  }

  startDuty(): Observable<DutyState> {
    return this.api.post<DutyState>('/field/duty/start');
  }

  endDuty(): Observable<DutyState> {
    return this.api.post<DutyState>('/field/duty/end');
  }

  sendPing(request: LocationPingRequest): Observable<LocationPingResponse> {
    return this.api.post<LocationPingResponse>('/field/location-pings', request);
  }
}
