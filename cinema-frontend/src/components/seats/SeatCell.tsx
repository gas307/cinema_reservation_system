interface SeatCellProps {
  seatId: string;
  row: string;
  number: number;
  status: 'available' | 'occupied' | 'selected';
  onClick: (seatId: string) => void;
}

export default function SeatCell({ seatId, row, number, status, onClick }: SeatCellProps) {
  const baseClasses = 'w-8 h-8 rounded text-xs font-medium flex items-center justify-center transition-colors';

  const statusClasses: Record<string, string> = {
    available: 'bg-green-100 text-green-800 hover:bg-green-200 cursor-pointer border border-green-300',
    occupied: 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300',
    selected: 'bg-indigo-500 text-white hover:bg-indigo-600 cursor-pointer border border-indigo-600',
  };

  return (
    <button
      type="button"
      className={`${baseClasses} ${statusClasses[status]}`}
      onClick={() => {
        if (status !== 'occupied') onClick(seatId);
      }}
      disabled={status === 'occupied'}
      title={`Row ${row}, Seat ${number}`}
      aria-label={`Row ${row}, Seat ${number} - ${status}`}
    >
      {number}
    </button>
  );
}
