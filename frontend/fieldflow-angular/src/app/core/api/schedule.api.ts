import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { DaySchedule, WeekSchedule } from '../models';
import { ApiClient } from './api-client';

/** Owner: MODULE 3. Endpoints: docs/API_CONTRACTS.md section 9. */
@Injectable({ providedIn: 'root' })
export class ScheduleApi {
  private readonly api = inject(ApiClient);

  day(date: string): Observable<DaySchedule> {
    return this.api.get<DaySchedule>('/schedule/day', { date });
  }

  /** weekStart must be a Monday (yyyy-MM-dd). */
  week(weekStart: string): Observable<WeekSchedule> {
    return this.api.get<WeekSchedule>('/schedule/week', { weekStart });
  }
}
