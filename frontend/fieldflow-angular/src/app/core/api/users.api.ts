import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateUserRequest, FieldStaffOption, Paged, ResetPasswordRequest, UpdateUserRequest, UserDto, UserListQuery,
} from '../models';
import { ApiClient } from './api-client';

/** Owner: MODULE 1. Endpoints: docs/API_CONTRACTS.md section 5. Administrator only, except fieldStaff(). */
@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly api = inject(ApiClient);

  list(query: UserListQuery = {}): Observable<Paged<UserDto>> {
    return this.api.get<Paged<UserDto>>('/users', query);
  }

  get(id: number): Observable<UserDto> {
    return this.api.get<UserDto>(`/users/${id}`);
  }

  create(request: CreateUserRequest): Observable<UserDto> {
    return this.api.post<UserDto>('/users', request);
  }

  update(id: number, request: UpdateUserRequest): Observable<UserDto> {
    return this.api.put<UserDto>(`/users/${id}`, request);
  }

  setActive(id: number, isActive: boolean): Observable<UserDto> {
    return this.api.patch<UserDto>(`/users/${id}/status`, { isActive });
  }

  resetPassword(id: number, request: ResetPasswordRequest): Observable<null> {
    return this.api.post<null>(`/users/${id}/reset-password`, request);
  }

  remove(id: number): Observable<null> {
    return this.api.delete(`/users/${id}`);
  }

  /** Planner + Administrator: active field staff for assignment drop-downs. */
  fieldStaff(): Observable<FieldStaffOption[]> {
    return this.api.get<FieldStaffOption[]>('/users/field-staff');
  }
}
