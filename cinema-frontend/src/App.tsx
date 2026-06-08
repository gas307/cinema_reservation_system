import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/shared/ErrorBoundary';
import PublicLayout from './components/layout/PublicLayout';
import AuthenticatedLayout from './components/layout/AuthenticatedLayout';
import AdminLayout from './components/layout/AdminLayout';
import ProtectedRoute from './components/routing/ProtectedRoute';
import AdminRoute from './components/routing/AdminRoute';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SchedulePage from './pages/SchedulePage';
import ScreeningDetailsPage from './pages/ScreeningDetailsPage';
import ReservationConfirmationPage from './pages/ReservationConfirmationPage';
import MyTicketsPage from './pages/MyTicketsPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import ForbiddenPage from './pages/ForbiddenPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import MovieManagementPage from './pages/admin/MovieManagementPage';
import ScreeningManagementPage from './pages/admin/ScreeningManagementPage';
import DiscountConfigPage from './pages/admin/DiscountConfigPage';

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route element={<PublicLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Authenticated routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AuthenticatedLayout />}>
              <Route path="/" element={<Navigate to="/schedule" replace />} />
              <Route path="/schedule" element={<SchedulePage />} />
              <Route path="/screenings/:id" element={<ScreeningDetailsPage />} />
              <Route path="/reservations/:id" element={<ReservationConfirmationPage />} />
              <Route path="/tickets" element={<MyTicketsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          {/* Admin routes */}
          <Route element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/movies" element={<MovieManagementPage />} />
              <Route path="/admin/screenings" element={<ScreeningManagementPage />} />
              <Route path="/admin/discounts" element={<DiscountConfigPage />} />
            </Route>
          </Route>

          {/* Forbidden */}
          <Route path="/forbidden" element={<ForbiddenPage />} />

          {/* Wildcard */}
          <Route path="*" element={<Navigate to="/schedule" replace />} />
        </Routes>
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
