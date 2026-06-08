import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth.store';

export default function AdminRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)();
  const isAdmin = useAuthStore((s) => s.isAdmin)();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/forbidden" replace />;
  return <Outlet />;
}
