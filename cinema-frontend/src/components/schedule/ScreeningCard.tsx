import { useNavigate } from 'react-router-dom';
import { formatDateTime, formatPrice } from '../../utils/formatters';
import type { ScreeningSummary } from '../../types/schedule.types';

interface ScreeningCardProps {
  screening: ScreeningSummary;
}

export default function ScreeningCard({ screening }: ScreeningCardProps) {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/screenings/${screening.screeningId}`)}
      className="bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow cursor-pointer border border-gray-100"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          navigate(`/screenings/${screening.screeningId}`);
        }
      }}
    >
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{screening.movieTitle}</h3>
      <div className="space-y-1 text-sm text-gray-600">
        <p>
          <span className="font-medium">Time:</span> {formatDateTime(screening.startTime)}
        </p>
        <p>
          <span className="font-medium">Hall:</span> {screening.hallName}
        </p>
        <p>
          <span className="font-medium">Price:</span> {formatPrice(screening.basePrice)}
        </p>
      </div>
    </div>
  );
}
