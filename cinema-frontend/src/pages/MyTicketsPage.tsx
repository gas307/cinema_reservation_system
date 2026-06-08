import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTickets } from '../api/booking.api';
import { extractErrorMessage } from '../api/client';
import type { TicketDetails } from '../types/booking.types';
import TicketCard from '../components/tickets/TicketCard';
import LoadingSkeleton from '../components/shared/LoadingSkeleton';

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState<TicketDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTickets = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getTickets();
        setTickets(data);
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, []);

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Tickets</h1>

      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <LoadingSkeleton key={i} />
          ))}
        </div>
      )}

      {error && !loading && (
        <p className="text-red-600 text-center py-8">{error}</p>
      )}

      {!loading && !error && tickets.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">No tickets yet.</p>
          <Link
            to="/schedule"
            className="text-indigo-600 hover:text-indigo-700 font-medium"
          >
            Browse the schedule →
          </Link>
        </div>
      )}

      {!loading && !error && tickets.length > 0 && (
        <div className="space-y-4">
          {tickets.map((ticket) => (
            <TicketCard key={ticket.ticketId} ticket={ticket} />
          ))}
        </div>
      )}
    </div>
  );
}
