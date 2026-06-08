import axios, { AxiosError } from 'axios';
import toast from 'react-hot-toast';

/**
 * Central Axios instance — single source of truth for all API communication.
 * Base URL uses Vite proxy: /api/v1 → http://localhost:8080/api/v1
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request Interceptor: Attach JWT ─────────────────────────────────────────
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('cinema-auth-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Response Interceptor: Global error handling ─────────────────────────────
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (!error.response) {
      toast.error('Connection failed. Please try again.');
      return Promise.reject(error);
    }

    const status = error.response.status;

    if (status === 401) {
      // Clear auth state and redirect to login
      localStorage.removeItem('cinema-auth-token');
      localStorage.removeItem('cinema-auth-storage');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    } else if (status === 403) {
      toast.error('You do not have permission to perform this action.');
    } else if (status >= 500) {
      toast.error('An unexpected error occurred. Please try again later.');
    }

    return Promise.reject(error);
  }
);

/**
 * Extracts a human-readable error message from an Axios error response.
 * Use this in catch blocks for form-level error display.
 */
export function extractErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) return 'An error occurred.';
  if (!error.response) return 'Connection failed. Please try again.';
  const data = error.response.data as { message?: string; error?: string } | undefined;
  return data?.message || data?.error || 'An error occurred.';
}

export default apiClient;
