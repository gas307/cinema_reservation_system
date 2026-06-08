import type { ReservationDetails as ReservationDetailsType } from '../../types/booking.types';
import { formatPrice } from '../../utils/formatters';

interface ReservationDetailsProps {
  reservation: ReservationDetailsType;
}

export default function ReservationDetails({ reservation }: ReservationDetailsProps) {
  const statusColors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    CONFIRMED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800',
    EXPIRED: 'bg-gray-100 text-gray-800',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold text-gray-900">Reservation Details</h2>
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[reservation.status] || 'bg-gray-100 text-gray-800'}`}>
          {reservation.status}
        </span>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-gray-500">Seats</h3>
        <div className="space-y-1">
          {reservation.seats.map((seat) => (
            <div key={seat.seatId} className="flex justify-between items-center bg-gray-50 rounded px-3 py-2 text-sm">
              <span className="text-gray-700">
                Seat {seat.seatId} — <span className="font-medium">{seat.ticketType}</span>
              </span>
              <span className="text-gray-900 font-medium">{formatPrice(seat.finalPrice)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-gray-200 flex justify-between items-center">
        <span className="font-semibold text-gray-900">Total Price:</span>
        <span className="font-bold text-lg text-indigo-600">{formatPrice(reservation.totalPrice)}</span>
      </div>
    </div>
  );
}
