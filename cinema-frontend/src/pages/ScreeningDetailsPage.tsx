import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getScreeningDetails, getScreeningSeats } from '../api/schedule.api';
import { createReservation } from '../api/booking.api';
import { extractErrorMessage } from '../api/client';
import { formatDateTime, formatPrice } from '../utils/formatters';
import type { ScreeningDetails, ScreeningSeat, TicketType } from '../types/schedule.types';
import SeatMap from '../components/seats/SeatMap';
import SeatSelectionList from '../components/seats/SeatSelectionList';
import LoadingSkeleton from '../components/shared/LoadingSkeleton';

export default function ScreeningDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [screening, setScreening] = useState<ScreeningDetails | null>(null);
  const [seats, setSeats] = useState<ScreeningSeat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<string>>(new Set());
  const [ticketTypes, setTicketTypes] = useState<Map<string, TicketType>>(new Map());
  const [reserving, setReserving] = useState(false);
  const [reserveError, setReserveError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [details, seatData] = await Promise.all([
          getScreeningDetails(id),
          getScreeningSeats(id),
        ]);
        setScreening(details);
        setSeats(seatData);
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const occupiedSeatIds = new Set(seats.filter((s) => s.occupied).map((s) => s.seatId));

  const handleToggleSeat = (seatId: string) => {
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      if (next.has(seatId)) {
        next.delete(seatId);
        setTicketTypes((prevTypes) => {
          const nextTypes = new Map(prevTypes);
          nextTypes.delete(seatId);
          return nextTypes;
        });
      } else {
        next.add(seatId);
      }
      return next;
    });
  };

  const handleChangeTicketType = (seatId: string, ticketType: TicketType) => {
    setTicketTypes((prev) => {
      const next = new Map(prev);
      next.set(seatId, ticketType);
      return next;
    });
  };

  const handleRemoveSeat = (seatId: string) => {
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      next.delete(seatId);
      return next;
    });
    setTicketTypes((prev) => {
      const next = new Map(prev);
      next.delete(seatId);
      return next;
    });
  };

  const allSeatsHaveTicketType = selectedSeatIds.size > 0 &&
    Array.from(selectedSeatIds).every((seatId) => ticketTypes.has(seatId));

  const handleCreateReservation = async () => {
    if (!id || !screening) return;
    setReserving(true);
    setReserveError(null);
    try {
      const seatSelections = Array.from(selectedSeatIds).map((seatId) => ({
        seatId,
        ticketType: ticketTypes.get(seatId)!,
      }));
      const response = await createReservation({
        screeningId: id,
        seats: seatSelections,
      });
      toast.success('Reservation created!');
      navigate(`/reservations/${response.reservationId}`);
    } catch (err) {
      const message = extractErrorMessage(err);
      setReserveError(message);
    } finally {
      setReserving(false);
    }
  };

  const selectedSeatObjects = seats.filter((s) => selectedSeatIds.has(s.seatId));

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-4 space-y-4">
        <LoadingSkeleton />
        <LoadingSkeleton />
      </div>
    );
  }

  if (error || !screening) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <p className="text-red-600 text-center py-8">{error || 'Screening not found.'}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      {/* Movie Info */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">{screening.movie.title}</h1>
        <p className="text-gray-600 mb-4">{screening.movie.description}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          <div>
            <span className="font-medium text-gray-500">Genre:</span>
            <p className="text-gray-900">{screening.movie.genre.replace('_', ' ')}</p>
          </div>
          <div>
            <span className="font-medium text-gray-500">Age Category:</span>
            <p className="text-gray-900">{screening.movie.ageCategory}</p>
          </div>
          <div>
            <span className="font-medium text-gray-500">Duration:</span>
            <p className="text-gray-900">{screening.movie.durationMin} min</p>
          </div>
          <div>
            <span className="font-medium text-gray-500">Start:</span>
            <p className="text-gray-900">{formatDateTime(screening.startTime)}</p>
          </div>
          <div>
            <span className="font-medium text-gray-500">End:</span>
            <p className="text-gray-900">{formatDateTime(screening.endTime)}</p>
          </div>
          <div>
            <span className="font-medium text-gray-500">Hall:</span>
            <p className="text-gray-900">{screening.hall.name}</p>
          </div>
          <div>
            <span className="font-medium text-gray-500">Base Price:</span>
            <p className="text-gray-900 font-semibold">{formatPrice(screening.basePrice)}</p>
          </div>
        </div>
      </div>

      {/* Seat Map */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Select Seats</h2>
        <SeatMap
          seats={seats}
          occupiedSeatIds={occupiedSeatIds}
          selectedSeatIds={selectedSeatIds}
          onToggleSeat={handleToggleSeat}
        />
      </div>

      {/* Seat Selection & Booking */}
      <div className="bg-white rounded-lg shadow p-6">
        <SeatSelectionList
          selectedSeats={selectedSeatObjects}
          ticketTypes={ticketTypes}
          discountRules={screening.discountRules}
          basePrice={screening.basePrice}
          onChangeTicketType={handleChangeTicketType}
          onRemoveSeat={handleRemoveSeat}
        />

        {reserveError && (
          <p className="text-red-600 text-sm mt-3">{reserveError}</p>
        )}

        <button
          type="button"
          onClick={handleCreateReservation}
          disabled={!allSeatsHaveTicketType || reserving}
          className="mt-4 w-full px-4 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
        >
          {reserving ? 'Creating Reservation...' : 'Create Reservation'}
        </button>
      </div>
    </div>
  );
}
