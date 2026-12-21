import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ChangePasswordRequest, LoginRequest, LoginResponse, UpdateProfileRequest, UserDto } from '../models';
import { ApiClient } from './api-client';

/** Owner: MODULE 1. Endpoints: docs/API_CONTRACTS.md section 4. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly api = inject(ApiClient);

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.api.post<LoginResponse>('/auth/login', request);
  }

  logout(): Observable<null> {
    return this.api.post<null>('/auth/logout');
  }

  me(): Observable<UserDto> {
    return this.api.get<UserDto>('/auth/me');
  }

  updateProfile(request: UpdateProfileRequest): Observable<UserDto> {
    return this.api.put<UserDto>('/auth/me/profile', request);
  }

  changePassword(request: ChangePasswordRequest): Observable<null> {
    return this.api.post<null>('/auth/me/change-password', request);
  }

}
