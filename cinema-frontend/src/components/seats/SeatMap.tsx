import type { ScreeningSeat } from '../../types/schedule.types';
import SeatCell from './SeatCell';

interface SeatMapProps {
  seats: ScreeningSeat[];
  occupiedSeatIds: Set<string>;
  selectedSeatIds: Set<string>;
  onToggleSeat: (seatId: string) => void;
}

export default function SeatMap({ seats, occupiedSeatIds, selectedSeatIds, onToggleSeat }: SeatMapProps) {
  // Group seats by row
  const rowsMap = new Map<string, ScreeningSeat[]>();
  for (const seat of seats) {
    const existing = rowsMap.get(seat.row) || [];
    existing.push(seat);
    rowsMap.set(seat.row, existing);
  }

  // Sort rows alphabetically, seats by number
  const sortedRows = Array.from(rowsMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([row, rowSeats]) => ({
      row,
      seats: rowSeats.sort((a, b) => a.number - b.number),
    }));

  const getStatus = (seat: ScreeningSeat): 'available' | 'occupied' | 'selected' => {
    if (occupiedSeatIds.has(seat.seatId) || seat.occupied) return 'occupied';
    if (selectedSeatIds.has(seat.seatId)) return 'selected';
    return 'available';
  };

  return (
    <div className="space-y-2">
      <div className="text-center text-sm text-gray-500 mb-4 bg-gray-100 py-2 rounded">
        SCREEN
      </div>
      {sortedRows.map(({ row, seats: rowSeats }) => (
        <div key={row} className="flex items-center gap-1">
          <span className="w-6 text-xs font-medium text-gray-500 text-right">{row}</span>
          <div className="flex gap-1 flex-wrap">
            {rowSeats.map((seat) => (
              <SeatCell
                key={seat.seatId}
                seatId={seat.seatId}
                row={seat.row}
                number={seat.number}
                status={getStatus(seat)}
                onClick={onToggleSeat}
              />
            ))}
          </div>
        </div>
      ))}
      <div className="flex gap-4 mt-4 text-xs text-gray-600 justify-center">
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-green-100 border border-green-300" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-indigo-500 border border-indigo-600" />
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded bg-gray-200 border border-gray-300" />
          <span>Occupied</span>
        </div>
      </div>
    </div>
  );
}
