import type { DiscountRule, TicketType, ScreeningSeat } from '../../types/schedule.types';
import { formatPrice } from '../../utils/formatters';

interface SeatSelectionListProps {
  selectedSeats: ScreeningSeat[];
  ticketTypes: Map<string, TicketType>;
  discountRules: DiscountRule[];
  basePrice: number;
  onChangeTicketType: (seatId: string, ticketType: TicketType) => void;
  onRemoveSeat: (seatId: string) => void;
}

const TICKET_TYPES: TicketType[] = ['NORMAL', 'STUDENT', 'SENIOR', 'CHILD'];

export default function SeatSelectionList({
  selectedSeats,
  ticketTypes,
  discountRules,
  basePrice,
  onChangeTicketType,
  onRemoveSeat,
}: SeatSelectionListProps) {
  const getDiscountFraction = (ticketType: TicketType): number => {
    const rule = discountRules.find((r) => r.ticketType === ticketType);
    return rule ? rule.fraction : 0;
  };

  const calculateSeatPrice = (ticketType: TicketType): number => {
    const fraction = getDiscountFraction(ticketType);
    return Math.round(basePrice * (1 - fraction) * 100) / 100;
  };

  const totalPrice = selectedSeats.reduce((sum, seat) => {
    const tt = ticketTypes.get(seat.seatId);
    if (!tt) return sum;
    return sum + calculateSeatPrice(tt);
  }, 0);

  if (selectedSeats.length === 0) {
    return (
      <p className="text-sm text-gray-500 py-4">Select seats from the map above.</p>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold text-gray-900">Selected Seats</h3>
      <div className="space-y-2">
        {selectedSeats.map((seat) => {
          const tt = ticketTypes.get(seat.seatId);
          return (
            <div key={seat.seatId} className="flex items-center gap-3 bg-gray-50 rounded p-2">
              <span className="text-sm font-medium text-gray-700 min-w-[80px]">
                Row {seat.row}, Seat {seat.number}
              </span>
              <select
                value={tt || ''}
                onChange={(e) => onChangeTicketType(seat.seatId, e.target.value as TicketType)}
                className="text-sm px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
                aria-label={`Ticket type for Row ${seat.row}, Seat ${seat.number}`}
              >
                <option value="">Select type</option>
                {TICKET_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type} {getDiscountFraction(type) > 0 ? `(-${(getDiscountFraction(type) * 100).toFixed(0)}%)` : ''}
                  </option>
                ))}
              </select>
              <span className="text-sm text-gray-600 ml-auto">
                {tt ? formatPrice(calculateSeatPrice(tt)) : '—'}
              </span>
              <button
                type="button"
                onClick={() => onRemoveSeat(seat.seatId)}
                className="text-red-500 hover:text-red-700 text-sm"
                aria-label={`Remove seat Row ${seat.row}, Seat ${seat.number}`}
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
      <div className="pt-3 border-t border-gray-200 flex justify-between items-center">
        <span className="font-semibold text-gray-900">Total:</span>
        <span className="font-bold text-lg text-indigo-600">{formatPrice(totalPrice)}</span>
      </div>

      {discountRules.length > 0 && (
        <div className="text-xs text-gray-500 mt-2">
          <p className="font-medium mb-1">Discount info:</p>
          {discountRules.map((rule) => (
            <span key={rule.ticketType} className="mr-3">
              {rule.ticketType}: {(rule.fraction * 100).toFixed(0)}% off
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
