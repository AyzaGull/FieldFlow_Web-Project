import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { StaffPosition } from '../models';
import { ApiClient } from './api-client';

/** Owner: MODULE 3. Endpoint: docs/API_CONTRACTS.md section 11. Poll every INTERVALS.mapPollMs. */
@Injectable({ providedIn: 'root' })
export class MapApi {
  private readonly api = inject(ApiClient);

  staffPositions(): Observable<StaffPosition[]> {
    return this.api.get<StaffPosition[]>('/map/staff-positions');
  }
}
