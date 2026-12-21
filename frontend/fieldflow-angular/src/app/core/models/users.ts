import { PageQuery } from './common';
import { UserRole } from './auth';

// Module 1 contracts (user management). FROZEN — see docs/API_CONTRACTS.md section 5.

export interface UserListQuery extends PageQuery {
  search?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  phone: string | null;
  isActive: boolean;
}

export interface UpdateUserRequest {
  fullName: string;
  email: string;
  role: UserRole;
  phone: string | null;
  isActive: boolean;
}

export interface ResetPasswordRequest {
  newPassword: string;
}

/** Active field staff, for assignment drop-downs (Planner + Administrator). */
export interface FieldStaffOption {
  id: number;
  fullName: string;
  phone: string | null;
}
