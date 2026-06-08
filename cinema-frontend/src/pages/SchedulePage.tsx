import { useEffect, useState, useCallback } from 'react';
import { getScreenings, type ScheduleFilters as ScheduleFiltersParams } from '../api/schedule.api';
import type { Genre, ScreeningSummary } from '../types/schedule.types';
import ScheduleFilters from '../components/schedule/ScheduleFilters';
import ScreeningCard from '../components/schedule/ScreeningCard';
import LoadingSkeleton from '../components/shared/LoadingSkeleton';
import { extractErrorMessage } from '../api/client';

export default function SchedulePage() {
  const [screenings, setScreenings] = useState<ScreeningSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState('');
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');

  const fetchScreenings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters: ScheduleFiltersParams = {};
      if (date) filters.date = date;
      if (title) filters.title = title;
      if (genre) filters.genre = genre as Genre;

      const data = await getScreenings(filters);
      setScreenings(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [date, title, genre]);

  useEffect(() => {
    fetchScreenings();
  }, [fetchScreenings]);

  return (
    <div className="max-w-4xl mx-auto p-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Schedule</h1>

      <ScheduleFilters
        date={date}
        title={title}
        genre={genre}
        onDateChange={setDate}
        onTitleChange={setTitle}
        onGenreChange={setGenre}
      />

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <LoadingSkeleton key={i} />
          ))}
        </div>
      )}

      {error && !loading && (
        <p className="text-red-600 text-center py-8">{error}</p>
      )}

      {!loading && !error && screenings.length === 0 && (
        <p className="text-gray-500 text-center py-8">No screenings found.</p>
      )}

      {!loading && !error && screenings.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {screenings.map((s) => (
            <ScreeningCard key={s.screeningId} screening={s} />
          ))}
        </div>
      )}
    </div>
  );
}
