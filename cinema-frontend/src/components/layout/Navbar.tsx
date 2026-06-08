import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth.store';
import { useNotificationStore } from '../../stores/notification.store';

export default function Navbar() {
  const profile = useAuthStore((s) => s.profile);
  const isAdmin = useAuthStore((s) => s.isAdmin)();
  const logout = useAuthStore((s) => s.logout);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between h-16 gap-2">
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/schedule" className="text-lg font-semibold text-indigo-600">
              Cinema
            </Link>
            <Link to="/schedule" className="text-sm text-gray-700 hover:text-indigo-600">
              Schedule
            </Link>
            <Link to="/tickets" className="text-sm text-gray-700 hover:text-indigo-600">
              My Tickets
            </Link>
            <Link to="/notifications" className="relative text-sm text-gray-700 hover:text-indigo-600">
              Notifications
              {unreadCount > 0 && (
                <span className="absolute -top-2 -right-4 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold text-white bg-red-500 rounded-full">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link to="/profile" className="text-sm text-gray-700 hover:text-indigo-600">
              Profile
            </Link>
            {isAdmin && (
              <Link to="/admin" className="text-sm text-gray-700 hover:text-indigo-600 font-medium">
                Admin Panel
              </Link>
            )}
          </div>
          <div className="flex items-center gap-4">
            {profile && (
              <span className="text-sm text-gray-600">
                {profile.firstName} {profile.lastName}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="text-sm text-red-600 hover:text-red-800 font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
