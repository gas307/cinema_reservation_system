import { type Page, type APIRequestContext, expect } from '@playwright/test';

/** Direct backend URL (bypasses Vite proxy) */
export const BACKEND_URL = 'http://localhost:8080/api/v1';

/** Frontend URL */
export const FRONTEND_URL = 'http://localhost:3000';

/** Generate a unique email for test isolation */
export function uniqueEmail(): string {
  return `e2e_${Date.now()}_${Math.random().toString(36).slice(2, 7)}@test.com`;
}

/** Register a new user via direct backend API */
export async function registerUserAPI(request: APIRequestContext, email: string, password: string): Promise<void> {
  const response = await request.post(`${BACKEND_URL}/identity/register`, {
    data: { email, password, firstName: 'Test', lastName: 'User' },
  });
  expect(response.ok(), `Registration failed: ${response.status()} ${await response.text()}`).toBeTruthy();
}

/** Login via direct backend API, returns JWT token */
export async function loginAPI(request: APIRequestContext, email: string, password: string): Promise<string> {
  const response = await request.post(`${BACKEND_URL}/identity/login`, {
    data: { email, password },
  });
  expect(response.ok(), `Login failed: ${response.status()}`).toBeTruthy();
  const body = await response.json();
  return body.token;
}

/** Inject auth token into browser localStorage so the SPA is authenticated */
export async function injectAuth(page: Page, token: string, role: 'CUSTOMER' | 'ADMIN' = 'CUSTOMER'): Promise<void> {
  await page.goto('/');
  await page.evaluate(({ token, role }) => {
    // Set the raw token for Axios interceptor
    localStorage.setItem('cinema-auth-token', token);
    // Set the Zustand persisted auth state
    const expiresAt = new Date(Date.now() + 3600_000).toISOString();
    const state = { state: { token, userRole: role, expiresAt, profile: null }, version: 0 };
    localStorage.setItem('cinema-auth-storage', JSON.stringify(state));
  }, { token, role });
  // Reload to pick up the auth state
  await page.reload();
}

/** Register + login + inject auth into page — full setup in one call */
export async function setupAuthenticatedUser(
  page: Page,
  request: APIRequestContext
): Promise<{ email: string; password: string; token: string }> {
  const email = uniqueEmail();
  const password = 'TestPass123!';
  await registerUserAPI(request, email, password);
  const token = await loginAPI(request, email, password);
  await injectAuth(page, token);
  return { email, password, token };
}
