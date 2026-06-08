import apiClient from './client';
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  ProfileResponse,
  UpdateProfileRequest,
  ChangePasswordRequest,
} from '../types/identity.types';

/**
 * Identity API module — single place to change if backend field names differ.
 */

export async function login(data: LoginRequest): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>('/identity/login', data);
  return response.data;
}

export async function register(data: RegisterRequest): Promise<RegisterResponse> {
  const response = await apiClient.post<RegisterResponse>('/identity/register', data);
  return response.data;
}

export async function getProfile(): Promise<ProfileResponse> {
  const response = await apiClient.get<ProfileResponse>('/identity/profile');
  return response.data;
}

export async function updateProfile(data: UpdateProfileRequest): Promise<void> {
  await apiClient.put('/identity/profile', data);
}

export async function changePassword(data: ChangePasswordRequest): Promise<void> {
  await apiClient.put('/identity/profile/password', data);
}
