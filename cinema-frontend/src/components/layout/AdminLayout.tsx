import { Link, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-indigo-700 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between h-14 gap-2">
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/admin/dashboard" className="text-lg font-semibold">
                Admin Panel
              </Link>
              <Link to="/admin/dashboard" className="text-sm hover:text-indigo-200">
                Dashboard
              </Link>
              <Link to="/admin/movies" className="text-sm hover:text-indigo-200">
                Movies
              </Link>
              <Link to="/admin/screenings" className="text-sm hover:text-indigo-200">
                Screenings
              </Link>
              <Link to="/admin/discounts" className="text-sm hover:text-indigo-200">
                Discounts
              </Link>
            </div>
            <Link to="/schedule" className="text-sm hover:text-indigo-200">
              ← Back to App
            </Link>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>
    </div>
  );
}
