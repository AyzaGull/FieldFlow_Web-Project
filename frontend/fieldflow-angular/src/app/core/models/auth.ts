// Module 1 contracts. FROZEN — see docs/API_CONTRACTS.md section 4.

export type UserRole = 'Administrator' | 'Planner' | 'FieldStaff';
export const USER_ROLES: UserRole[] = ['Administrator', 'Planner', 'FieldStaff'];

export interface UserDto {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  phone: string | null;
  isActive: boolean;
  lastLoginAt: string | null;   // ISO instant (UTC)
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresAt: string;            // ISO instant (UTC)
  user: UserDto;
  /** Route to open after login, chosen by the server from the role. */
  landingPath: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
