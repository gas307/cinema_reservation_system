// ─── Identity Context DTOs ───────────────────────────────────────────────────
// Single source of truth for backend response/request shapes.
// If the backend uses different field names, change ONLY here.

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  /** JWT token string — backend field: "token" */
  token: string;
  /** ISO timestamp when the token expires */
  expiresAt: string;
  /** User role: CUSTOMER or ADMIN */
  role: 'CUSTOMER' | 'ADMIN';
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface RegisterResponse {
  userId: string;
}

export interface ProfileResponse {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'CUSTOMER' | 'ADMIN';
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
