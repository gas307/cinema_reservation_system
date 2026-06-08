import { useCountdown } from '../../hooks/useCountdown';

interface ReservationTimerProps {
  expiresAt: string;
  onExpired: () => void;
}

export default function ReservationTimer({ expiresAt, onExpired }: ReservationTimerProps) {
  const remainingSeconds = useCountdown(expiresAt, onExpired);

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const isUrgent = remainingSeconds <= 120;

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-mono font-semibold ${
      remainingSeconds === 0
        ? 'bg-red-100 text-red-700'
        : isUrgent
          ? 'bg-orange-100 text-orange-700'
          : 'bg-green-100 text-green-700'
    }`}>
      <span>⏱</span>
      <span>{remainingSeconds === 0 ? 'Expired' : formatted}</span>
    </div>
  );
}
