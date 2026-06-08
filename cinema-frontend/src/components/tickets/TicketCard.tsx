import type { TicketDetails } from '../../types/booking.types';
import { formatDateTime, formatPrice } from '../../utils/formatters';
import QrCodeDownload from './QrCodeDownload';

interface TicketCardProps {
  ticket: TicketDetails;
}

export default function TicketCard({ ticket }: TicketCardProps) {
  return (
    <div className="bg-white rounded-lg shadow p-4 sm:p-6 border border-gray-100">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Info section */}
        <div className="flex-1 space-y-2">
          <p className="text-xs text-gray-500">
            {formatDateTime(ticket.createdAt)}
          </p>

          <div className="space-y-1">
            {ticket.seats.map((seat) => (
              <div key={seat.seatId} className="flex justify-between items-center text-sm bg-gray-50 rounded px-3 py-1.5">
                <span className="text-gray-700">
                  Row {seat.rowLabel}, Seat {seat.seatNumber} —{' '}
                  <span className="font-medium">{seat.ticketType}</span>
                </span>
                <span className="text-gray-900 font-medium">{formatPrice(seat.finalPrice)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* QR section */}
        <div className="flex-shrink-0">
          <QrCodeDownload qrCodeData={ticket.qrCodeData} ticketId={ticket.ticketId} />
        </div>
      </div>
    </div>
  );
}
