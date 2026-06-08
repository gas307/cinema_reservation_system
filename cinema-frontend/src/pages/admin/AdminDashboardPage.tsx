import { Link } from 'react-router-dom';

const cards = [
  {
    title: 'Movies',
    description: 'Add, edit, and remove movies from the catalog.',
    emoji: '🎬',
    to: '/admin/movies',
  },
  {
    title: 'Screenings',
    description: 'Schedule screenings, set times, and manage halls.',
    emoji: '📅',
    to: '/admin/screenings',
  },
  {
    title: 'Discounts',
    description: 'Configure discount fractions per ticket type.',
    emoji: '🏷️',
    to: '/admin/discounts',
  },
];

export default function AdminDashboardPage() {
  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card) => (
          <Link
            key={card.to}
            to={card.to}
            className="block p-6 bg-white rounded-lg shadow hover:shadow-md transition-shadow border border-gray-200"
          >
            <div className="text-4xl mb-3">{card.emoji}</div>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">{card.title}</h2>
            <p className="text-sm text-gray-600">{card.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
