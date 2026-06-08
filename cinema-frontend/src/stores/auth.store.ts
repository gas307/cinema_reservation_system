import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  userRole: 'CUSTOMER' | 'ADMIN' | null;
  expiresAt: string | null;
  profile: { firstName: string; lastName: string; email: string } | null;

  setAuth: (token: string, role: 'CUSTOMER' | 'ADMIN', expiresAt: string) => void;
  setProfile: (profile: AuthState['profile']) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      userRole: null,
      expiresAt: null,
      profile: null,

      setAuth: (token, role, expiresAt) => {
        set({ token, userRole: role, expiresAt });
        // Also store token separately for the Axios interceptor (reads from localStorage directly)
        localStorage.setItem('cinema-auth-token', token);
      },

      setProfile: (profile) => set({ profile }),

      logout: () => {
        set({ token: null, userRole: null, expiresAt: null, profile: null });
        localStorage.removeItem('cinema-auth-token');
      },

      isAuthenticated: () => {
        const { token, expiresAt } = get();
        if (!token || !expiresAt) return false;
        // Check if token has expired
        return new Date(expiresAt).getTime() > Date.now();
      },

      isAdmin: () => {
        return get().isAuthenticated() && get().userRole === 'ADMIN';
      },
    }),
    {
      name: 'cinema-auth-storage',
      partialize: (state) => ({
        token: state.token,
        userRole: state.userRole,
        expiresAt: state.expiresAt,
        profile: state.profile,
      }),
    }
  )
);
