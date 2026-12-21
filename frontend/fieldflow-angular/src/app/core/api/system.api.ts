import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Health, Meta } from '../models';
import { ApiClient } from './api-client';

/** FROZEN starter endpoints. */
@Injectable({ providedIn: 'root' })
export class SystemApi {
  private readonly api = inject(ApiClient);

  health(): Observable<Health> {
    return this.api.get<Health>('/health');
  }

  meta(): Observable<Meta> {
    return this.api.get<Meta>('/meta');
  }
}
